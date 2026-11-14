import { Sidebar } from "@/components/Sidebar";
import { SidebarProvider } from "@/context/SidebarContext";
import { DeliveryNotificationsProvider } from "@/context/DeliveryNotificationsContext";

export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <DeliveryNotificationsProvider>
      <SidebarProvider>
        <div className="flex h-full min-h-0 overflow-hidden">
          <Sidebar />
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            <div
              data-workspace-scroll
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
            >
              {children}
            </div>
          </div>
        </div>
      </SidebarProvider>
    </DeliveryNotificationsProvider>
  );
}
