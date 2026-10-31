from django.core.exceptions import ValidationError
from rest_framework.exceptions import NotFound, PermissionDenied

from apps.core.models import SME
from .models import UserProfile

NO_BUSINESS_MESSAGE = (
    "Your account is not linked to a business yet. "
    "Ask an administrator to assign you to one."
)


def default_role_for(user):
    """Role implied by Django's own flags, used when a user has no profile yet."""
    if user.is_superuser:
        return 'admin'
    if user.is_staff:
        return 'manager'
    return 'staff'


def ensure_profile(user):
    """
    Return the user's profile, creating it if missing.

    New profiles take the role implied by the user's staff/superuser flags so that
    creating one never changes what role the user appears to have.
    """
    profile, _ = UserProfile.objects.get_or_create(
        user=user, defaults={'role': default_role_for(user)}
    )
    return profile


def get_user_sme(user):
    """
    Return the business (SME) a user's chats and queries are scoped to,
    or None if an administrator has not assigned one.
    """
    profile = getattr(user, 'profile', None)
    if profile is not None and profile.sme_id:
        return profile.sme
    return None


def resolve_request_sme(user, requested_id=None):
    """
    Decide which business a request may act on.

    - No id requested: the user's own business (None if not assigned).
    - The user's own id: allowed.
    - Another business's id: only staff may do this (for testing and support).
      Everyone else gets a 403, and an unknown id gets a 404.
    """
    own = get_user_sme(user)
    if not requested_id:
        return own
    if own is not None and str(own.id) == str(requested_id):
        return own
    if not user.is_staff:
        raise PermissionDenied("You do not have access to this business.")
    try:
        return SME.objects.get(id=requested_id)
    except (SME.DoesNotExist, ValueError, ValidationError):
        raise NotFound("SME tenant not found.")
