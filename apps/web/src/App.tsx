import { useEffect } from "react";
import { ServicesContext, type Services } from "./app/services";
import { AppShell } from "./features/layout/AppShell";
import { useWorkspace } from "./state/workspace-store";

/** Services come in as a prop, so tests can pass fakes (in-memory storage, fake compiler). */
export function App({ services }: { services: Services }) {
  const openLastOrCreate = useWorkspace((s) => s.openLastOrCreate);

  useEffect(() => {
    void openLastOrCreate(services);
  }, [services, openLastOrCreate]);

  return (
    <ServicesContext.Provider value={services}>
      <AppShell />
    </ServicesContext.Provider>
  );
}
