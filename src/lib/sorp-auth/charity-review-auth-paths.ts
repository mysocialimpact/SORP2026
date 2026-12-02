export const CHARITY_SIGN_IN = "/charity-impact-reports/sign-in/";
export const CHARITY_VERIFY_RETURN = CHARITY_SIGN_IN + "?verified=1";
export const CHARITY_VERIFY_API = "/api/charity-review-sign-in/?action=verify";
export const CHARITY_INTAKE_RETURN = "/charity-impact-reports/#submit-a-report";
const workspace = /^\/charity-impact-reports\/workspace\/(?:[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\/)?$/i;
export function reportSignInReturn(value?: string) {
  return value && workspace.test(value) ? value : CHARITY_INTAKE_RETURN;
}
