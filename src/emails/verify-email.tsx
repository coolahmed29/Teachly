/** Email verification message. */
import { Button, Text } from "@react-email/components";
import { EmailLayout } from "@/emails/layout";

export function VerifyEmail({ name, url }: { name: string; url: string }) {
  return (
    <EmailLayout preview="Verify your Teachly email">
      <Text style={{ color: "hsl(175 44% 9%)", fontSize: "16px" }}>Hello {name},</Text>
      <Text style={{ color: "hsl(175 44% 9%)", fontSize: "15px" }}>Confirm this address to finish creating your account.</Text>
      <Button href={url} style={{ backgroundColor: "hsl(175 44% 11%)", color: "hsl(40 33% 98%)", borderRadius: "4px", padding: "12px 20px" }}>
        Verify email
      </Button>
    </EmailLayout>
  );
}
