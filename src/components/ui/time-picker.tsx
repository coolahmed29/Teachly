/** Time field. */
import { Input } from "@/components/ui/input";

export function TimePicker(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <Input type="time" {...props} />;
}
