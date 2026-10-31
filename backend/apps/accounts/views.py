from django.contrib.auth.models import User
from django.core.exceptions import ValidationError
from django.db.models import Q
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


def sme_payload(sme):
    return {'id': str(sme.id), 'name': sme.name} if sme else None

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

        # Check if the user exists by username or email
        user = User.objects.filter(
            Q(username__iexact=username_or_email) | Q(email__iexact=username_or_email)
        ).first()

        if user and user.check_password(password):
            if not user.is_active:
                return Response({
                    "detail": "Your account is pending administrator approval. Please wait for an administrator to activate your access."
                }, status=status.HTTP_403_FORBIDDEN)
            # Ensure the serializer receives the actual username
            data = request.data.copy()
            data['username'] = user.username
            request._full_data = data

        return super().post(request, *args, **kwargs)

class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        username = request.data.get('username', '').strip()
        email = request.data.get('email', '').strip().lower()
        password = request.data.get('password', '')
        requested_role = request.data.get('role', 'staff').lower()

        if not username or not email or not password:
            return Response(
                {"detail": "Username, email, and password are required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if len(password) < 6:
            return Response(
                {"detail": "Password must be at least 6 characters long."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if User.objects.filter(username__iexact=username).exists():
            return Response(
                {"detail": "A user with this username already exists."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if User.objects.filter(email__iexact=email).exists():
            return Response(
                {"detail": "A user with this email address already exists."},
                status=status.HTTP_400_BAD_REQUEST
            )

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
