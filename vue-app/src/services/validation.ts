// Keep reset-email validation aligned with the legacy frontend.
export function validEmail(email: string) {
  const pattern =
    /^(([^\s"(),.:;<>@[\\\]]+(\.[^\s"(),.:;<>@[\\\]]+)*)|(".+"))@((\[(?:\d{1,3}\.){3}\d{1,3}])|(([\dA-Za-z-]+\.)+[A-Za-z]{2,}))$/;
  return pattern.test(email.toLowerCase());
}
