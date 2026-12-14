/** Tab list built on Radix. */
import * as TabsPrimitive from "@radix-ui/react-tabs";

export function Tabs({
  tabs,
}: {
  tabs: { value: string; label: string; content: React.ReactNode }[];
}) {
  return (
    <TabsPrimitive.Root defaultValue={tabs[0]?.value}>
      <TabsPrimitive.List className="flex gap-2">
        {tabs.map((tab) => (
          <TabsPrimitive.Trigger key={tab.value} value={tab.value} className="btn btn-line btn-auth data-[state=active]:btn-ink">
            {tab.label}
          </TabsPrimitive.Trigger>
        ))}
      </TabsPrimitive.List>
      {tabs.map((tab) => (
        <TabsPrimitive.Content key={tab.value} value={tab.value} className="mt-4">
          {tab.content}
        </TabsPrimitive.Content>
      ))}
    </TabsPrimitive.Root>
  );
}
