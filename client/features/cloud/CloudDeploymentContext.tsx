import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useDeployment } from "@/context/DeploymentContext";
import {
  getArtProviders,
  getArtQuotaStatus,
  type ArtProviderId,
  type ArtProviderInfo,
  type ArtQuotaStatus,
} from "../../api/art";

export interface CloudDeploymentState {
  isCloud: boolean;
  providers: ArtProviderInfo[];
  selectedProvider: ArtProviderId;
  setSelectedProvider: (provider: ArtProviderId) => void;
  quota: ArtQuotaStatus | null;
  authRequired: boolean;
  refreshCloudState: () => Promise<void>;
}

const DEFAULT_PROVIDERS: ArtProviderInfo[] = [
  { id: "muse", label: "Muse Cloud", available: true, requires_auth: true },
  { id: "z-image", label: "Z-Image Daemon", available: true, requires_auth: false },
];

const CloudDeploymentContext = createContext<CloudDeploymentState>({
  isCloud: false,
  providers: DEFAULT_PROVIDERS,
  selectedProvider: "z-image",
  setSelectedProvider: () => {},
  quota: null,
  authRequired: false,
  refreshCloudState: async () => {},
});

const LS_PROVIDER_KEY = "airunner_art_provider";

function readInitialProvider(isCloud: boolean): ArtProviderId {
  try {
    const saved = localStorage.getItem(LS_PROVIDER_KEY);
    if (saved === "muse" || saved === "z-image" || saved === "local") {
      return saved;
    }
  } catch {
    // localStorage unavailable
  }
  return isCloud ? "muse" : "z-image";
}

export function CloudDeploymentProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { isCloud } = useDeployment();
  const [providers, setProviders] = useState<ArtProviderInfo[]>(DEFAULT_PROVIDERS);
  const [selectedProvider, setSelectedProviderState] = useState<ArtProviderId>(
    () => readInitialProvider(isCloud),
  );
  const [quota, setQuota] = useState<ArtQuotaStatus | null>(null);
  const [authRequired, setAuthRequired] = useState(false);

  const setSelectedProvider = useCallback((provider: ArtProviderId) => {
    setSelectedProviderState(provider);
    try {
      localStorage.setItem(LS_PROVIDER_KEY, provider);
    } catch {
      // ignore storage failure
    }
  }, []);

  const refreshCloudState = useCallback(async () => {
    if (!isCloud) return;
    try {
      const [providerRes, quotaRes] = await Promise.allSettled([
        getArtProviders(),
        getArtQuotaStatus(),
      ]);
      if (
        providerRes.status === "fulfilled" &&
        Array.isArray(providerRes.value.providers) &&
        providerRes.value.providers.length > 0
      ) {
        setProviders(providerRes.value.providers);
      }
      if (quotaRes.status === "fulfilled") {
        setQuota(quotaRes.value);
        setAuthRequired(!quotaRes.value.authenticated);
      } else {
        const msg =
          quotaRes.reason instanceof Error ? quotaRes.reason.message : "";
        if (/\b(401|403)\b/.test(msg)) {
          setAuthRequired(true);
        }
      }
    } catch {
      // Non-fatal in standalone/offline mode
    }
  }, [isCloud]);

  useEffect(() => {
    if (!isCloud) return;
    refreshCloudState();
    const onRefresh = () => {
      void refreshCloudState();
    };
    window.addEventListener("airunner:quota-updated", onRefresh);
    window.addEventListener("airunner:auth-changed", onRefresh);
    return () => {
      window.removeEventListener("airunner:quota-updated", onRefresh);
      window.removeEventListener("airunner:auth-changed", onRefresh);
    };
  }, [isCloud, refreshCloudState]);

  const value = useMemo<CloudDeploymentState>(
    () => ({
      isCloud,
      providers,
      selectedProvider,
      setSelectedProvider,
      quota,
      authRequired,
      refreshCloudState,
    }),
    [
      isCloud,
      providers,
      selectedProvider,
      setSelectedProvider,
      quota,
      authRequired,
      refreshCloudState,
    ],
  );

  return (
    <CloudDeploymentContext.Provider value={value}>
      {children}
    </CloudDeploymentContext.Provider>
  );
}

export function useCloudDeployment(): CloudDeploymentState {
  return useContext(CloudDeploymentContext);
}
