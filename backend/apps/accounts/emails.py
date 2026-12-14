import logging
import threading
from django.conf import settings
from django.core.mail import EmailMultiAlternatives

logger = logging.getLogger(__name__)

def _send_approval_email_task(user_email: str, username: str, role_title: str):
    """Worker task executed in a background thread to send the approval email."""
    try:
        frontend_url = getattr(settings, 'FRONTEND_URL', 'http://localhost:5173')
        login_url = f"{frontend_url.rstrip('/')}/login"
        from_email = settings.DEFAULT_FROM_EMAIL

        subject = "🎉 Your Account Has Been Approved - SME Business Intelligence Agent"

        # Plain text version
        text_content = f"""Hello {username},

Great news! Your account on the Autonomous SME Business Intelligence Agent platform has been reviewed and approved by an administrator.

Your Account Details:
- Username: {username}
- Assigned Role: {role_title}
- Status: Active / Approved

You can now log in to access your dashboard, query company documents, and explore business sales analytics:
{login_url}

Key Features Available to You:
• Natural language conversational business analytics
• Automated SQL queries over sales, revenue, and product trends
• Semantic document retrieval with verifiable citations
• Role-based operational dashboards

If you have any questions or did not register this account, please contact your SME system administrator.

Best regards,
SME Business Intelligence Team
"""

        # Modern, professional HTML version
        html_content = f"""<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Account Approved</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f8fafc; padding: 40px 15px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
          
          <!-- Header Banner -->
          <tr>
            <td style="background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%); padding: 36px 32px; text-align: center;">
              <div style="display: inline-block; width: 48px; height: 48px; border-radius: 12px; background: rgba(255, 255, 255, 0.1); border: 1px solid rgba(255, 255, 255, 0.2); margin-bottom: 12px; line-height: 48px; font-size: 24px;">
                ⚡
              </div>
              <h1 style="color: #ffffff; font-size: 24px; font-weight: 700; margin: 0 0 6px 0; letter-spacing: -0.02em;">
                SME Business Intelligence Agent
              </h1>
              <p style="color: #93c5fd; font-size: 14px; margin: 0; font-weight: 500;">
                Autonomous Retrieval-Augmented Generation & Analytics
              </p>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding: 36px 32px;">
              <h2 style="color: #0f172a; font-size: 20px; font-weight: 600; margin: 0 0 14px 0;">
                Account Approved 🎉
              </h2>
              <p style="color: #475569; font-size: 15px; line-height: 1.6; margin: 0 0 24px 0;">
                Hello <strong style="color: #0f172a;">{username}</strong>,
              </p>
              <p style="color: #475569; font-size: 15px; line-height: 1.6; margin: 0 0 24px 0;">
                Great news! Your account registration has been reviewed and approved by an administrator. Your account is now active and ready for use.
              </p>

              <!-- Account Info Box -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f1f5f9; border-radius: 12px; border: 1px solid #e2e8f0; margin-bottom: 28px;">
                <tr>
                  <td style="padding: 18px 22px;">
                    <table width="100%" cellpadding="4" cellspacing="0" style="font-size: 14px;">
                      <tr>
                        <td width="35%" style="color: #64748b; font-weight: 500;">Username:</td>
                        <td style="color: #0f172a; font-weight: 600;">{username}</td>
                      </tr>
                      <tr>
                        <td style="color: #64748b; font-weight: 500;">Assigned Role:</td>
                        <td>
                          <span style="display: inline-block; background-color: #dbeafe; color: #1e40af; padding: 3px 10px; border-radius: 9999px; font-size: 12px; font-weight: 600; text-transform: uppercase;">
                            {role_title}
                          </span>
                        </td>
                      </tr>
                      <tr>
                        <td style="color: #64748b; font-weight: 500;">Access Status:</td>
                        <td style="color: #16a34a; font-weight: 600;">Active & Approved ✓</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Call to Action Button -->
              <div style="text-align: center; margin-bottom: 32px;">
                <a href="{login_url}" style="display: inline-block; background: #0f172a; color: #ffffff; text-decoration: none; padding: 14px 36px; border-radius: 9999px; font-size: 15px; font-weight: 600; box-shadow: 0 4px 6px -1px rgba(15, 23, 42, 0.2);">
                  Log In to Your Dashboard →
                </a>
              </div>

              <!-- Key Capabilities -->
              <div style="border-top: 1px solid #e2e8f0; padding-top: 24px; margin-bottom: 12px;">
                <h3 style="color: #334155; font-size: 14px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; margin: 0 0 12px 0;">
                  What you can do now:
                </h3>
                <ul style="color: #475569; font-size: 14px; line-height: 1.8; margin: 0; padding-left: 20px;">
                  <li>Ask natural language business and financial questions</li>
                  <li>Query sales, inventory, and revenue metrics with instant SQL insights</li>
                  <li>Search uploaded company documents and policies with citations</li>
                  <li>Collaborate with authorized team members securely</li>
                </ul>
              </div>

            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px 32px; text-align: center;">
              <p style="color: #94a3b8; font-size: 12px; line-height: 1.5; margin: 0 0 6px 0;">
                If you did not register for this account, please notify your system administrator immediately.
              </p>
              <p style="color: #64748b; font-size: 12px; font-weight: 500; margin: 0;">
                © 2026 SME Autonomous Business Intelligence Agent. All rights reserved.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
"""

        msg = EmailMultiAlternatives(
            subject=subject,
            body=text_content,
            from_email=from_email,
            to=[user_email]
        )
        msg.attach_alternative(html_content, "text/html")
        msg.send(fail_silently=False)
        logger.info(f"Account approval email successfully dispatched to {user_email} ({username})")

    except Exception as e:
        logger.error(f"Failed to dispatch account approval email to {user_email}: {e}", exc_info=True)


def send_account_approved_email(user, role: str = None):
    """
    Triggers an account approval email asynchronously in a background thread.
    Does not block request execution or UI latency.
    """
    if not user.email:
        logger.warning(f"Cannot send approval email: User {user.username} (ID: {user.id}) has no email address.")
        return

    # Determine human-friendly role title
    if not role:
        if hasattr(user, 'profile') and user.profile.role:
            role = user.profile.role
        elif user.is_superuser:
            role = 'Administrator'
        elif user.is_staff:
            role = 'Manager'
        else:
            role = 'Staff'

    role_title = role.capitalize()

    # Dispatch in background daemon thread
    thread = threading.Thread(
        target=_send_approval_email_task,
        args=(user.email, user.username, role_title),
        daemon=True
    )
    thread.start()


def _send_password_reset_email_task(user_email: str, username: str, reset_url: str):
    """Worker task executed in a background thread to send the password reset email."""
    try:
        from_email = settings.DEFAULT_FROM_EMAIL
        subject = "🔑 Reset Your Password - SME Business Intelligence Agent"

        text_content = f"""Hello {username},

We received a request to reset your password for your SME Business Intelligence Agent account.

To choose a new password, please visit the following link:
{reset_url}

This link is valid for 24 hours. For security reasons, please do not share this link with anyone.

If you did not request a password reset, you can safely ignore this email — your password will remain unchanged.

Best regards,
SME Business Intelligence Team
"""

        html_content = f"""<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Password Reset</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f8fafc; padding: 40px 15px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
          
          <!-- Header Banner -->
          <tr>
            <td style="background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%); padding: 36px 32px; text-align: center;">
              <div style="display: inline-block; width: 48px; height: 48px; border-radius: 12px; background: rgba(255, 255, 255, 0.1); border: 1px solid rgba(255, 255, 255, 0.2); margin-bottom: 12px; line-height: 48px; font-size: 24px;">
                ⚡
              </div>
              <h1 style="color: #ffffff; font-size: 24px; font-weight: 700; margin: 0 0 6px 0; letter-spacing: -0.02em;">
                SME Business Intelligence Agent
              </h1>
              <p style="color: #93c5fd; font-size: 14px; margin: 0; font-weight: 500;">
                Account Security & Password Recovery
              </p>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding: 36px 32px;">
              <h2 style="color: #0f172a; font-size: 20px; font-weight: 600; margin: 0 0 14px 0;">
                Password Reset Request
              </h2>
              <p style="color: #475569; font-size: 15px; line-height: 1.6; margin: 0 0 20px 0;">
                Hello <strong style="color: #0f172a;">{username}</strong>,
              </p>
              <p style="color: #475569; font-size: 15px; line-height: 1.6; margin: 0 0 24px 0;">
                We received a request to reset the password associated with your account on the <strong>SME Business Intelligence Agent</strong> platform.
              </p>

              <!-- Call to Action Button -->
              <div style="text-align: center; margin: 32px 0;">
                <a href="{reset_url}" style="display: inline-block; background: #2563eb; color: #ffffff; text-decoration: none; padding: 14px 38px; border-radius: 9999px; font-size: 15px; font-weight: 600; box-shadow: 0 4px 6px -1px rgba(37, 99, 235, 0.3);">
                  Reset Your Password →
                </a>
              </div>

              <!-- Security Information Box -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f8fafc; border-radius: 12px; border: 1px solid #e2e8f0; margin-bottom: 24px;">
                <tr>
                  <td style="padding: 16px 20px; font-size: 13px; color: #64748b; line-height: 1.6;">
                    <strong style="color: #334155;">Security Notice:</strong>
                    <ul style="margin: 8px 0 0 0; padding-left: 20px; color: #64748b;">
                      <li>This link is valid for <strong>24 hours</strong>.</li>
                      <li>If you did not request this password reset, please ignore this email; your account remains secure.</li>
                      <li>Never share this reset link with anyone.</li>
                    </ul>
                  </td>
                </tr>
              </table>

              <!-- Fallback Link -->
              <p style="color: #94a3b8; font-size: 12px; line-height: 1.5; margin: 0;">
                If the button above does not work, copy and paste this URL into your web browser:<br>
                <a href="{reset_url}" style="color: #2563eb; word-break: break-all; text-decoration: underline;">{reset_url}</a>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px 32px; text-align: center;">
              <p style="color: #64748b; font-size: 12px; font-weight: 500; margin: 0;">
                © 2026 SME Autonomous Business Intelligence Agent. All rights reserved.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
"""

        msg = EmailMultiAlternatives(
            subject=subject,
            body=text_content,
            from_email=from_email,
            to=[user_email]
        )
        msg.attach_alternative(html_content, "text/html")
        msg.send(fail_silently=False)
        logger.info(f"Password reset email successfully dispatched to {user_email} ({username})")

    except Exception as e:
        logger.error(f"Failed to dispatch password reset email to {user_email}: {e}", exc_info=True)


def send_password_reset_email(user, reset_url: str):
    """
    Triggers a password reset email asynchronously in a background thread.
    Does not block request execution or UI latency.
    """
    if not user.email:
        logger.warning(f"Cannot send password reset email: User {user.username} (ID: {user.id}) has no email address.")
        return

    thread = threading.Thread(
        target=_send_password_reset_email_task,
        args=(user.email, user.username, reset_url),
        daemon=True
    )
    thread.start()
