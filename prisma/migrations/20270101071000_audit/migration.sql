CREATE FUNCTION reject_audit_mutation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Audit rows are append-only';
END;
$$;
CREATE TRIGGER protect_audits BEFORE UPDATE OR DELETE OR TRUNCATE ON "EraseAudit"
FOR EACH STATEMENT EXECUTE FUNCTION reject_audit_mutation();
REVOKE UPDATE, DELETE, TRUNCATE ON "EraseAudit" FROM PUBLIC;
