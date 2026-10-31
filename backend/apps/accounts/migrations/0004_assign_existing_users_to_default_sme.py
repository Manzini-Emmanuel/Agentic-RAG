from django.db import migrations


def assign_existing_users(apps, schema_editor):
    """
    Until now every user was silently served by the oldest business. Make that
    explicit so nobody loses access when users must be assigned to a business.
    Users with no profile get one, with the role their staff/superuser flags imply.
    """
    SME = apps.get_model('core', 'SME')
    User = apps.get_model('auth', 'User')
    UserProfile = apps.get_model('accounts', 'UserProfile')

    default_sme = SME.objects.order_by('created_at').first()
    if default_sme is None:
        return

    for user in User.objects.all():
        profile = UserProfile.objects.filter(user=user).first()
        if profile is None:
            role = 'admin' if user.is_superuser else ('manager' if user.is_staff else 'staff')
            UserProfile.objects.create(user=user, role=role, sme=default_sme)
        elif profile.sme_id is None:
            profile.sme = default_sme
            profile.save(update_fields=['sme'])


class Migration(migrations.Migration):

    dependencies = [
        ('accounts', '0003_userprofile_sme'),
        ('core', '0002_evaluationrun'),
    ]

    operations = [
        migrations.RunPython(assign_existing_users, migrations.RunPython.noop),
    ]
