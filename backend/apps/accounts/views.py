import re
from django.contrib.auth.models import User
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError
from django.core.validators import validate_email as django_validate_email
from django.db.models import Q
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.conf import settings
from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, IsAdminUser, AllowAny
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.tokens import RefreshToken
from apps.core.models import SME
from .models import UserProfile
from .tenancy import get_user_sme, ensure_profile
from .emails import send_password_reset_email


def sme_payload(sme):
    return {'id': str(sme.id), 'name': sme.name} if sme else None


def validate_password_complexity(password: str) -> list[str]:
    """
    Validates that password:
    1. Length > 6 characters (i.e. len >= 7)
    2. Contains at least 1 uppercase letter
    3. Contains at least 1 number
    4. Contains at least 1 symbol
    """
    reasons = []
    if len(password) <= 6:
        reasons.append("more than 6 characters")
    if not re.search(r'[A-Z]', password):
        reasons.append("at least 1 uppercase letter (A-Z)")
    if not re.search(r'[0-9]', password):
        reasons.append("at least 1 number (0-9)")
    if not re.search(r'[^a-zA-Z0-9]', password):
        reasons.append("at least 1 symbol (e.g. !@#$%^&*)")
    return reasons

class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        # Custom claims in JWT payload
        role = 'staff'
        if hasattr(user, 'profile') and user.profile.role:
            role = user.profile.role
        elif user.is_superuser:
            role = 'admin'
        elif user.is_staff:
            role = 'manager'
            
        token['username'] = user.username
        token['role'] = role
        token['is_staff'] = user.is_staff
        token['is_superuser'] = user.is_superuser
        return token

class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer

    def post(self, request, *args, **kwargs):
        username_or_email = request.data.get('username', '').strip()
        password = request.data.get('password', '')

        # Input validation for login
        errors = {}
        if not username_or_email:
            errors['username'] = "Email or username is required."
        if not password:
            errors['password'] = "Password is required."

        if errors:
            return Response({
                "detail": "Please provide both your email/username and password.",
                "errors": errors
            }, status=status.HTTP_400_BAD_REQUEST)

        # Check if the user exists by username or email
        user = User.objects.filter(
            Q(username__iexact=username_or_email) | Q(email__iexact=username_or_email)
        ).first()

        if user:
            if not user.check_password(password):
                return Response({
                    "detail": "Invalid credentials. Please verify your email/username and password.",
                    "errors": {"password": "Incorrect password."}
                }, status=status.HTTP_401_UNAUTHORIZED)

            if not user.is_active:
                return Response({
                    "detail": "Your account is pending administrator approval. Please wait for an administrator to activate your access."
                }, status=status.HTTP_403_FORBIDDEN)

            # Ensure the serializer receives the actual canonical username
            data = request.data.copy()
            data['username'] = user.username
            request._full_data = data
        else:
            return Response({
                "detail": "No active account found with the given credentials.",
                "errors": {"username": "User not found."}
            }, status=status.HTTP_401_UNAUTHORIZED)

        return super().post(request, *args, **kwargs)

class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        username = request.data.get('username', '').strip()
        email = request.data.get('email', '').strip().lower()
        password = request.data.get('password', '')
        confirm_password = request.data.get('confirm_password', '')
        requested_role = request.data.get('role', 'staff').lower()

        errors = {}

        # 1. Username Validation
        if not username:
            errors['username'] = "Username is required."
        elif len(username) < 3:
            errors['username'] = "Username must be at least 3 characters long."
        elif len(username) > 30:
            errors['username'] = "Username cannot exceed 30 characters."
        elif not re.match(r'^[a-zA-Z0-9_.-]+$', username):
            errors['username'] = "Username can only contain letters, numbers, and .-_ without spaces."
        elif User.objects.filter(username__iexact=username).exists():
            errors['username'] = "A user with this username already exists."

        # 2. Email Validation
        if not email:
            errors['email'] = "Email address is required."
        else:
            try:
                django_validate_email(email)
                if '.' not in email.split('@')[-1]:
                    errors['email'] = "Please enter a valid email domain (e.g. name@company.com)."
            except ValidationError:
                errors['email'] = "Please enter a valid email address."

            if 'email' not in errors and User.objects.filter(email__iexact=email).exists():
                errors['email'] = "A user with this email address already exists."

        # 3. Password Validation
        if not password:
            errors['password'] = "Password is required."
        else:
            complexity_issues = validate_password_complexity(password)
            if complexity_issues:
                errors['password'] = f"Weak password. Password must have {', '.join(complexity_issues)}."

        # 4. Confirm Password Match (if provided by client)
        if confirm_password and password != confirm_password:
            errors['confirm_password'] = "Passwords do not match."

        if errors:
            first_error_msg = next(iter(errors.values()))
            return Response({
                "detail": first_error_msg,
                "errors": errors
            }, status=status.HTTP_400_BAD_REQUEST)

        valid_roles = ['admin', 'manager', 'analyst', 'staff']
        if requested_role not in valid_roles:
            requested_role = 'staff'

        # Create user with is_active=False (Requires admin approval)
        user = User.objects.create_user(
            username=username,
            email=email,
            password=password,
            is_active=False
        )

        UserProfile.objects.create(
            user=user,
            role=requested_role
        )

        return Response({
            "message": "Registration successful! Your account is pending administrator approval.",
            "username": user.username,
            "status": "pending_approval"
        }, status=status.HTTP_201_CREATED)


class ForgotPasswordView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email_or_username = request.data.get('email', '').strip()
        if not email_or_username:
            return Response({
                "detail": "Please enter your registered email address.",
                "errors": {"email": "Email is required."}
            }, status=status.HTTP_400_BAD_REQUEST)

        # Look up user by email or username
        user = User.objects.filter(
            Q(email__iexact=email_or_username) | Q(username__iexact=email_or_username)
        ).first()

        # Always return 200 to prevent user enumeration
        success_message = "If an account exists with this email, a password reset link has been sent to your inbox."

        if user and user.email:
            try:
                uidb64 = urlsafe_base64_encode(force_bytes(user.pk))
                token = default_token_generator.make_token(user)
                frontend_url = getattr(settings, 'FRONTEND_URL', 'http://localhost:5173').rstrip('/')
                reset_url = f"{frontend_url}/reset-password?uid={uidb64}&token={token}"

                # Send email asynchronously
                send_password_reset_email(user, reset_url)
            except Exception as e:
                # Log error but return generic success message to client
                pass

        return Response({
            "detail": success_message,
            "success": True
        }, status=status.HTTP_200_OK)


class VerifyResetTokenView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        uidb64 = request.query_params.get('uid', '')
        token = request.query_params.get('token', '')

        if not uidb64 or not token:
            return Response({
                "valid": False,
                "detail": "Missing reset token or user identifier."
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            uid = force_str(urlsafe_base64_decode(uidb64))
            user = User.objects.get(pk=uid)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            user = None

        if user is not None and default_token_generator.check_token(user, token):
            return Response({
                "valid": True,
                "username": user.username
            }, status=status.HTTP_200_OK)

        return Response({
            "valid": False,
            "detail": "This password reset link is invalid or has expired."
        }, status=status.HTTP_400_BAD_REQUEST)


class ResetPasswordView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        uidb64 = request.data.get('uid', '')
        token = request.data.get('token', '')
        new_password = request.data.get('password', '')
        confirm_password = request.data.get('confirm_password', '')

        errors = {}

        if not uidb64 or not token:
            return Response({
                "detail": "Invalid reset request parameters.",
                "errors": {"token": "Missing reset token or user identifier."}
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            uid = force_str(urlsafe_base64_decode(uidb64))
            user = User.objects.get(pk=uid)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            user = None

        if user is None or not default_token_generator.check_token(user, token):
            return Response({
                "detail": "This password reset link is invalid or has expired. Please request a new one.",
                "errors": {"token": "Invalid or expired token."}
            }, status=status.HTTP_400_BAD_REQUEST)

        # Validate password
        if not new_password:
            errors['password'] = "New password is required."
        else:
            complexity_issues = validate_password_complexity(new_password)
            if complexity_issues:
                errors['password'] = f"Weak password. Password must have {', '.join(complexity_issues)}."

        if confirm_password and new_password != confirm_password:
            errors['confirm_password'] = "Passwords do not match."

        if errors:
            first_error_msg = next(iter(errors.values()))
            return Response({
                "detail": first_error_msg,
                "errors": errors
            }, status=status.HTTP_400_BAD_REQUEST)

        # Reset password
        user.set_password(new_password)
        user.save()

        return Response({
            "detail": "Your password has been successfully reset! You can now log in with your new password.",
            "success": True
        }, status=status.HTTP_200_OK)

class CurrentUserView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        role = 'staff'
        if hasattr(user, 'profile') and user.profile.role:
            role = user.profile.role
        elif user.is_superuser:
            role = 'admin'
        elif user.is_staff:
            role = 'manager'

        return Response({
            'id': user.id,
            'username': user.username,
            'email': user.email,
            'role': role,
            'is_staff': user.is_staff,
            'is_superuser': user.is_superuser,
            'is_active': user.is_active,
            'sme': sme_payload(get_user_sme(user)),
        })

class AdminUserListView(APIView):
    permission_classes = [IsAuthenticated, IsAdminUser]

    def get(self, request):
        users = User.objects.select_related('profile', 'profile__sme').all().order_by('-date_joined')
        data = []
        for u in users:
            role = 'staff'
            if hasattr(u, 'profile') and u.profile.role:
                role = u.profile.role
            elif u.is_superuser:
                role = 'admin'
            elif u.is_staff:
                role = 'manager'

            created_at = u.date_joined.isoformat() if u.date_joined else None
            data.append({
                'id': u.id,
                'username': u.username,
                'email': u.email,
                'role': role,
                'is_staff': u.is_staff,
                'is_superuser': u.is_superuser,
                'is_active': u.is_active,
                'date_joined': created_at,
                'last_login': u.last_login.isoformat() if u.last_login else None,
                'sme': sme_payload(u.profile.sme) if hasattr(u, 'profile') else None,
            })
        return Response(data)

class AdminUserDetailView(APIView):
    permission_classes = [IsAuthenticated, IsAdminUser]

    def patch(self, request, user_id):
        try:
            target_user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response({"detail": "User not found."}, status=status.HTTP_404_NOT_FOUND)

        # Update approval / active status
        if 'is_active' in request.data:
            target_user.is_active = bool(request.data['is_active'])

        # Update role if provided
        if 'role' in request.data:
            new_role = request.data['role'].lower()
            valid_roles = ['admin', 'manager', 'analyst', 'staff', 'administrator']
            
            normalized_role = 'admin' if new_role in ['admin', 'administrator'] else new_role
            if normalized_role in ['admin', 'manager', 'analyst', 'staff']:
                profile, _ = UserProfile.objects.get_or_create(user=target_user)
                profile.role = normalized_role
                profile.save()

                if normalized_role == 'admin':
                    target_user.is_staff = True
                    target_user.is_superuser = True
                elif normalized_role == 'manager':
                    target_user.is_staff = True
                    target_user.is_superuser = False
                else:
                    target_user.is_staff = False
                    target_user.is_superuser = False

        # Assign (or clear) the business this user belongs to
        if 'sme_id' in request.data:
            sme_id = request.data['sme_id']
            profile = ensure_profile(target_user)
            if sme_id in (None, ''):
                profile.sme = None
            else:
                try:
                    profile.sme = SME.objects.get(id=sme_id)
                except (SME.DoesNotExist, ValueError, ValidationError):
                    return Response({"detail": "Business not found."}, status=status.HTTP_400_BAD_REQUEST)
            profile.save()

        target_user.save()

        role = 'staff'
        if hasattr(target_user, 'profile') and target_user.profile.role:
            role = target_user.profile.role
        elif target_user.is_superuser:
            role = 'admin'
        elif target_user.is_staff:
            role = 'manager'

        return Response({
            'id': target_user.id,
            'username': target_user.username,
            'email': target_user.email,
            'role': role,
            'is_staff': target_user.is_staff,
            'is_superuser': target_user.is_superuser,
            'is_active': target_user.is_active,
            'sme': sme_payload(target_user.profile.sme) if hasattr(target_user, 'profile') else None,
        })

    def delete(self, request, user_id):
        if request.user.id == user_id:
            return Response(
                {"detail": "You cannot delete your own administrative account."},
                status=status.HTTP_400_BAD_REQUEST
            )
        try:
            target_user = User.objects.get(id=user_id)
            target_user.delete()
            return Response({"message": "User deleted successfully."})
        except User.DoesNotExist:
            return Response({"detail": "User not found."}, status=status.HTTP_404_NOT_FOUND)
