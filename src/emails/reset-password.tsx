/** Password reset message. */
import { Button, Text } from "@react-email/components";
import { EmailLayout } from "@/emails/layout";

export function ResetPasswordEmail({ name, url }: { name: string; url: string }) {
  return (
    <EmailLayout preview="Reset your Teachly password">
      <Text style={{ color: "hsl(175 44% 9%)", fontSize: "16px" }}>Hello {name},</Text>
      <Text style={{ color: "hsl(175 44% 9%)", fontSize: "15px" }}>Use the link below to choose a new password. It expires in one hour.</Text>
      <Button href={url} style={{ backgroundColor: "hsl(175 44% 11%)", color: "hsl(40 33% 98%)", borderRadius: "4px", padding: "12px 20px" }}>
        Reset password
      </Button>
    </EmailLayout>
  );
}
