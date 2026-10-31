import logging
from django.db.models.signals import pre_save, post_save
from django.dispatch import receiver
from django.contrib.auth.models import User
from .emails import send_account_approved_email

logger = logging.getLogger(__name__)

@receiver(pre_save, sender=User)
def check_user_activation_transition(sender, instance, **kwargs):
    """
    Checks if an existing inactive user is transitioning to active (Approved).
    """
    if instance.pk:
        try:
            previous = User.objects.get(pk=instance.pk)
            # True only if previous status was inactive (False) and new status is active (True)
            instance._became_active = (not previous.is_active and instance.is_active)
        except User.DoesNotExist:
            instance._became_active = False
    else:
        instance._became_active = False

@receiver(post_save, sender=User)
def send_approval_email_on_activation(sender, instance, created, **kwargs):
    """
    Dispatches approval email if the user transitioned from inactive to active.
    """
    if getattr(instance, '_became_active', False) and instance.email:
        logger.info(f"User '{instance.username}' has been approved (is_active=True). Triggering approval email to {instance.email}.")
        send_account_approved_email(instance)
