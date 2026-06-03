-- Reset passwords for seed users
-- aa  → Marius1.
-- bb  → Marius1.
-- admin → admin

UPDATE "Users"
SET password = '$2b$12$/v4HAQQHWM.udI3TnSY.zO5loMQ5XBKLOLcOcBo9OgqzUIeWRVBA6'
WHERE username IN ('aa', 'bb');

UPDATE "Users"
SET password = '$2b$12$5JDRholrvUQ.q.q.FsRf7uHzeYh0krKtAheTYUBoPROxieI3g8lw.'
WHERE username = 'admin';

-- Verify
SELECT id, username, LEFT(password, 10) AS hash_preview FROM "Users" WHERE username IN ('aa', 'bb', 'admin');
