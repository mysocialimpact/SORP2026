/** Maps PostgreSQL/network errors to a fixed vocabulary. Never log message,
 * hostname, connection string, SQL, or any data attached to an error object. */
const failures: Record<string, string> = {
  "28P01": "database_authentication",
  "28000": "database_authorisation",
  "3D000": "database_missing",
  "3F000": "schema_missing",
  "42P01": "rate_table_missing",
  "42501": "rate_table_permission",
  "25006": "database_read_only",
  "42P10": "rate_index_missing",
  "55P03": "rate_table_locked",
  "57014": "database_query_timeout",
  "57000": "database_query_cancelled",
  "57P03": "database_starting",
  "53300": "database_pool_exhausted",
  "42P18": "rate_query_parameter",
  "08P01": "database_protocol",
  "08001": "database_connection",
  "08006": "database_connection",
  ECONNRESET: "database_connection",
  ECONNREFUSED: "database_connection",
  ETIMEDOUT: "database_connection_timeout",
  ENOTFOUND: "database_dns",
  EAI_AGAIN: "database_dns",
  UNABLE_TO_VERIFY_LEAF_SIGNATURE: "database_tls",
  SELF_SIGNED_CERT_IN_CHAIN: "database_tls",
  CERT_HAS_EXPIRED: "database_tls",
};

export function contributionDatabaseFailure(cause: unknown) {
  let candidate = cause;
  for (let depth = 0; depth < 2; depth += 1) {
    if (typeof candidate !== "object" || !candidate) break;
    if ("code" in candidate && typeof candidate.code === "string" && Object.hasOwn(failures, candidate.code))
      return failures[candidate.code];
    candidate = "cause" in candidate ? candidate.cause : null;
  }
  return "database_unknown";
}
