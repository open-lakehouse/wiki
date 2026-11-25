import { createFileRoute, redirect } from "@tanstack/react-router";

// The wiki lives under /wiki; its own domain's root goes to the Main Page.
export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({ to: "/wiki/$", params: { _splat: "Main_Page" }, statusCode: 301 });
  },
});
