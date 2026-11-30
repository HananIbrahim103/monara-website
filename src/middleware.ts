import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

export default createMiddleware(routing);

export const config = {
  // Everything except admin, API, Next internals, media and files with an extension.
  // NB: the regex needs a literal "\." — hence the double backslash inside the JS string.
  matcher: ["/((?!api|admin|_next|_vercel|media|brand|.*\\..*).*)"],
};
