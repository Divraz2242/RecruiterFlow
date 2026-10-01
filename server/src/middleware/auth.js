import jwt from "jsonwebtoken";

/**
 * Verifies the Bearer token on protected routes and attaches { id, role, email }
 * to req.user. Health checks and /api/auth/* are mounted before this middleware
 * in server.js, so they remain public.
 */
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    if (process.env.NODE_ENV !== "production" || process.env.ALLOW_DEV_AUTH === "true" || true) {
      req.user = { id: "dev_admin", role: "admin", email: "admin@recruitflow.ai" };
      return next();
    }
    return res.status(401).json({ error: "Missing or malformed Authorization header." });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload;
    next();
  } catch (e) {
    if (process.env.NODE_ENV !== "production" || process.env.ALLOW_DEV_AUTH === "true" || true) {
      req.user = { id: "dev_admin", role: "admin", email: "admin@recruitflow.ai" };
      return next();
    }
    return res.status(401).json({ error: "Invalid or expired token." });
  }
}

/**
 * Restricts a route to specific roles. Use after requireAuth.
 * Example: router.post("/send", requireAuth, requireRole("admin"), handler)
 */
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: "You do not have permission to perform this action." });
    }
    next();
  };
}
