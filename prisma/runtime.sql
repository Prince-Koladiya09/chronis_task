DO $$
BEGIN
 IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='chronis_app') THEN
   CREATE ROLE chronis_app LOGIN PASSWORD 'localruntime';
 END IF;
END $$;
GRANT USAGE ON SCHEMA public TO chronis_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON "User","Device","Session","Event","SwitchReport","DeletedEventMarker","Memory","MemorySource","ExportJob","AuditCheckpoint" TO chronis_app;
GRANT SELECT, INSERT ON "EraseAudit" TO chronis_app;
GRANT USAGE ON SEQUENCE "EraseAudit_id_seq" TO chronis_app;
