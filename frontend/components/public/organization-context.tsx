
"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import {
  getPublicOrganization,
  type PublicOrganization,
} from "@/lib/api/public";

interface OrganizationContextValue {
  organization: PublicOrganization | null;
  loading: boolean;
  error: boolean;
  refresh: () => void;
}

const OrganizationContext =
  createContext<OrganizationContextValue | null>(null);

export function OrganizationProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [organization, setOrganization] =
    useState<PublicOrganization | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let cancelled = false;

    getPublicOrganization()
      .then((data) => {
        if (!cancelled) {
          setOrganization(data);
          setError(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setOrganization(null);
          setError(true);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [revision]);

  function refresh() {
    setLoading(true);
    setError(false);
    setRevision((previous) => previous + 1);
  }

  return (
    <OrganizationContext.Provider
      value={{
        organization,
        loading,
        error,
        refresh,
      }}
    >
      {children}
    </OrganizationContext.Provider>
  );
}

export function useOrganization() {
  const context = useContext(OrganizationContext);

  if (!context) {
    throw new Error(
      "useOrganization must be used inside OrganizationProvider",
    );
  }

  return context;
}
