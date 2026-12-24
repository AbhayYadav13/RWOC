"use client";

import { AuthProvider } from "../context/AuthContext";
import { EventProvider } from "../context/EventContext";
import Layout from "./Layout";

export default function ClientProviders({ children }) {
  return (
    <AuthProvider>
      <EventProvider>
        <Layout>{children}</Layout>
      </EventProvider>
    </AuthProvider>
  );
}
