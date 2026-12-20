-- =====================================================================
-- PART III: EER CONSTRAINTS IMPLEMENTATION (Member 3)
-- Run AFTER Member 2's script (tables + sample data).
-- Each section: (a) valid proof  (b) invalid test that Oracle rejects.
-- Take a screenshot of each result/error. ROLLBACK keeps data clean.
-- =====================================================================

-- ---------------------------------------------------------------------
-- STEP 0 (one time): two astronauts who are in NEITHER subclass.
-- Needed to prove PARTIAL participation of the (o) specialization.
-- Tell Member 4 to add these to the main data script too.
-- ---------------------------------------------------------------------
INSERT INTO ASTRONAUT VALUES (31, 'Bilal', 'Ahmed', TO_DATE('1990-03-05','YYYY-MM-DD'), 'Cadet', 7);
INSERT INTO ASTRONAUT VALUES (32, 'Laura', 'Weber', TO_DATE('1991-07-12','YYYY-MM-DD'), 'Cadet', 2);
INSERT INTO ASTRONAUT_NATIONALITY VALUES (31, 'Pakistani');
INSERT INTO ASTRONAUT_NATIONALITY VALUES (32, 'German');
COMMIT;

-- =====================================================================
-- 1. ONE-TO-ONE (1:1)  LAUNCH_SITE operates CONTROL_CENTER (total both sides)
--    Implemented by: LAUNCH_SITE.CenterID = FOREIGN KEY + UNIQUE + NOT NULL
-- =====================================================================
PROMPT ===== 1:1 VALID: each site with its single control center =====
SELECT s.SiteID, s.Site_Name, c.CenterID, c.Center_Name
FROM   LAUNCH_SITE s JOIN CONTROL_CENTER c ON c.CenterID = s.CenterID
ORDER  BY s.SiteID;

PROMPT ===== 1:1 INVALID: second site using control center 1 (expect ORA-00001) =====
INSERT INTO LAUNCH_SITE VALUES (11, 'Test Site', 'Nowhere', 'USA', 1);
ROLLBACK;

-- =====================================================================
-- 2. ONE-TO-MANY (1:N)  SPACE_AGENCY manages MISSION
--    Implemented by: FK (AgencyID) on the MANY side (MISSION)
-- =====================================================================
PROMPT ===== 1:N VALID: one agency, many missions =====
SELECT a.Agency_Name, COUNT(m.MissionID) AS Missions
FROM   SPACE_AGENCY a LEFT JOIN MISSION m ON m.AgencyID = a.AgencyID
GROUP  BY a.Agency_Name
ORDER  BY a.Agency_Name;

PROMPT ===== 1:N INVALID: mission for a non-existent agency (expect ORA-02291) =====
INSERT INTO MISSION VALUES (11, 'Test Mission', 'Test', 'Test', SYSDATE, 'Active', 999);
ROLLBACK;

-- =====================================================================
-- 3. MANY-TO-MANY (M:N)  ASTRONAUT assigned to MISSION (Role, Assigned_Date)
--    Implemented by: separate table MISSION_ASSIGNMENT, composite PK
-- =====================================================================
PROMPT ===== M:N VALID: astronaut 31 on two missions, mission 1 has many astronauts =====
INSERT INTO MISSION_ASSIGNMENT VALUES (31, 1, 'Backup Crew', SYSDATE);
INSERT INTO MISSION_ASSIGNMENT VALUES (31, 2, 'Observer',    SYSDATE);

SELECT m.Mission_Name, a.First_Name || ' ' || a.Last_Name AS Astronaut, ma.Role
FROM   MISSION_ASSIGNMENT ma
JOIN   ASTRONAUT a ON a.AstronautID = ma.AstronautID
JOIN   MISSION   m ON m.MissionID   = ma.MissionID
WHERE  ma.MissionID IN (1, 2) OR ma.AstronautID = 31
ORDER  BY m.MissionID, a.AstronautID;

PROMPT ===== M:N INVALID: same astronaut + mission twice (expect ORA-00001) =====
INSERT INTO MISSION_ASSIGNMENT VALUES (31, 1, 'Duplicate', SYSDATE);
ROLLBACK;

-- =====================================================================
-- 4. TOTAL PARTICIPATION (double line)  MISSION must have an agency
--    Implemented by: FK column declared NOT NULL
-- =====================================================================
PROMPT ===== TOTAL INVALID: mission without an agency (expect ORA-01400) =====
INSERT INTO MISSION VALUES (11, 'Orphan Mission', 'Test', 'Test', SYSDATE, 'Active', NULL);
ROLLBACK;

-- =====================================================================
-- 5. PARTIAL PARTICIPATION (single line)  SATELLITE commissioned by CUSTOMER
--    Implemented by: FK column CustomerID is NULLABLE
-- =====================================================================
PROMPT ===== PARTIAL VALID: satellite with no customer is accepted =====
INSERT INTO SATELLITE VALUES (11, 'Test Satellite', 'Weather', 100, 'LEO', 1, NULL);
SELECT SatelliteID, Satellite_Name, MissionID, CustomerID FROM SATELLITE WHERE SatelliteID = 11;
ROLLBACK;

-- =====================================================================
-- 6. MULTIVALUED ATTRIBUTES  Nationality (ASTRONAUT), Contact_No (CONTROL_CENTER)
--    Implemented by: separate tables, composite PK (owner key + value)
-- =====================================================================
PROMPT ===== MULTIVALUED VALID: astronauts with more than one nationality =====
SELECT a.AstronautID, a.First_Name || ' ' || a.Last_Name AS Astronaut, n.Nationality
FROM   ASTRONAUT a JOIN ASTRONAUT_NATIONALITY n ON n.AstronautID = a.AstronautID
WHERE  a.AstronautID IN (SELECT AstronautID FROM ASTRONAUT_NATIONALITY
                         GROUP BY AstronautID HAVING COUNT(*) > 1)
ORDER  BY a.AstronautID, n.Nationality;

PROMPT ===== MULTIVALUED VALID: control centers with several contact numbers =====
SELECT c.Center_Name, cc.Contact_No
FROM   CONTROL_CENTER c JOIN CONTROL_CENTER_CONTACT cc ON cc.CenterID = c.CenterID
WHERE  c.CenterID IN (SELECT CenterID FROM CONTROL_CENTER_CONTACT
                      GROUP BY CenterID HAVING COUNT(*) > 1)
ORDER  BY c.CenterID, cc.Contact_No;

PROMPT ===== MULTIVALUED INVALID: same nationality twice (expect ORA-00001) =====
INSERT INTO ASTRONAUT_NATIONALITY VALUES (1, 'American');
ROLLBACK;

-- =====================================================================
-- 7. SUPERCLASS / SUBCLASS  ASTRONAUT -> PILOT_ASTRONAUT, MISSION_SPECIALIST
--    Implemented by: subclass PK = FK to superclass PK (inherits attributes via JOIN)
-- =====================================================================
PROMPT ===== SUPER/SUBCLASS VALID: subclass joined with its superclass =====
SELECT a.AstronautID, a.First_Name, a.Last_Name, a.Rank, pa.Flight_Hours
FROM   ASTRONAUT a JOIN PILOT_ASTRONAUT pa ON pa.AstronautID = a.AstronautID
ORDER  BY a.AstronautID;

PROMPT ===== SUPER/SUBCLASS INVALID: subclass row without a superclass row (expect ORA-02291) =====
INSERT INTO PILOT_ASTRONAUT VALUES (999, 1000);
ROLLBACK;

-- =====================================================================
-- 8. DISJOINT (d), TOTAL  LAUNCH -> SUCCESSFUL / FAILED / DELAYED_LAUNCH
--    Implemented by: Result column + composite FK (MissionID, Launch_No, Result)
--    + CHECK (Result = 'Success'/'Failure'/'Delayed') in each subclass.
--    So a launch can sit in only the ONE subclass that matches its Result.
-- =====================================================================
PROMPT ===== d VALID: each launch is in exactly one subclass =====
SELECT l.MissionID, l.Launch_No, l.Result,
       CASE WHEN s.Launch_No IS NOT NULL THEN 'SUCCESSFUL_LAUNCH'
            WHEN f.Launch_No IS NOT NULL THEN 'FAILED_LAUNCH'
            WHEN d.Launch_No IS NOT NULL THEN 'DELAYED_LAUNCH' END AS Subclass
FROM   LAUNCH l
LEFT JOIN SUCCESSFUL_LAUNCH s ON s.MissionID = l.MissionID AND s.Launch_No = l.Launch_No
LEFT JOIN FAILED_LAUNCH     f ON f.MissionID = l.MissionID AND f.Launch_No = l.Launch_No
LEFT JOIN DELAYED_LAUNCH    d ON d.MissionID = l.MissionID AND d.Launch_No = l.Launch_No
WHERE  l.MissionID IN (1, 2)
ORDER  BY l.MissionID, l.Launch_No;

PROMPT ===== d TOTAL CHECK: launches in not-exactly-one subclass (expect 0 rows) =====
SELECT l.MissionID, l.Launch_No, l.Result
FROM   LAUNCH l
LEFT JOIN SUCCESSFUL_LAUNCH s ON s.MissionID = l.MissionID AND s.Launch_No = l.Launch_No
LEFT JOIN FAILED_LAUNCH     f ON f.MissionID = l.MissionID AND f.Launch_No = l.Launch_No
LEFT JOIN DELAYED_LAUNCH    d ON d.MissionID = l.MissionID AND d.Launch_No = l.Launch_No
WHERE (CASE WHEN s.Launch_No IS NOT NULL THEN 1 ELSE 0 END
     + CASE WHEN f.Launch_No IS NOT NULL THEN 1 ELSE 0 END
     + CASE WHEN d.Launch_No IS NOT NULL THEN 1 ELSE 0 END) <> 1;

PROMPT ===== d INVALID 1: Success launch (1,1) put into FAILED_LAUNCH (expect ORA-02291) =====
INSERT INTO FAILED_LAUNCH (MissionID, Launch_No, Failure_Cause) VALUES (1, 1, 'Test');
ROLLBACK;

PROMPT ===== d INVALID 2: wrong Result value forced into FAILED_LAUNCH (expect ORA-02290) =====
INSERT INTO FAILED_LAUNCH VALUES (1, 1, 'Success', 'Test');
ROLLBACK;

-- =====================================================================
-- 9. OVERLAPPING (o), PARTIAL  ASTRONAUT -> PILOT_ASTRONAUT, MISSION_SPECIALIST
--    Overlapping: one astronaut may be in BOTH subclasses.
--    Partial: an astronaut may be in NEITHER.
-- =====================================================================
PROMPT ===== o VALID: astronauts classified by subclass membership =====
SELECT a.AstronautID, a.First_Name || ' ' || a.Last_Name AS Astronaut,
       CASE WHEN pa.AstronautID IS NOT NULL AND ms.AstronautID IS NOT NULL THEN 'BOTH (overlap)'
            WHEN pa.AstronautID IS NOT NULL THEN 'Pilot only'
            WHEN ms.AstronautID IS NOT NULL THEN 'Specialist only'
            ELSE 'NEITHER (partial)' END AS Membership
FROM   ASTRONAUT a
LEFT JOIN PILOT_ASTRONAUT    pa ON pa.AstronautID = a.AstronautID
LEFT JOIN MISSION_SPECIALIST ms ON ms.AstronautID = a.AstronautID
ORDER  BY a.AstronautID;

PROMPT ===== o PROOF: counts per membership type =====
SELECT Membership, COUNT(*) AS Total FROM (
  SELECT CASE WHEN pa.AstronautID IS NOT NULL AND ms.AstronautID IS NOT NULL THEN 'BOTH (overlap)'
              WHEN pa.AstronautID IS NOT NULL THEN 'Pilot only'
              WHEN ms.AstronautID IS NOT NULL THEN 'Specialist only'
              ELSE 'NEITHER (partial)' END AS Membership
  FROM ASTRONAUT a
  LEFT JOIN PILOT_ASTRONAUT    pa ON pa.AstronautID = a.AstronautID
  LEFT JOIN MISSION_SPECIALIST ms ON ms.AstronautID = a.AstronautID)
GROUP BY Membership;

-- =====================================================================
-- 10. UNION / CATEGORY (U)  SATELLITE_CUSTOMER = PRIVATE_COMPANY or UNIVERSITY
--     Implemented by: two nullable FKs + CHECK that exactly ONE is filled
-- =====================================================================
PROMPT ===== U VALID: each customer is exactly one type =====
SELECT sc.CustomerID,
       CASE WHEN sc.CompanyID IS NOT NULL THEN 'Private Company' ELSE 'University' END AS Customer_Type,
       COALESCE(pc.Company_Name, u.University_Name) AS Customer_Name
FROM   SATELLITE_CUSTOMER sc
LEFT JOIN PRIVATE_COMPANY pc ON pc.CompanyID    = sc.CompanyID
LEFT JOIN UNIVERSITY      u  ON u.UniversityID  = sc.UniversityID
ORDER  BY sc.CustomerID;

PROMPT ===== U INVALID 1: customer that is BOTH company and university (expect ORA-02290) =====
INSERT INTO SATELLITE_CUSTOMER VALUES (11, 'x@test.com', 1, 1);
ROLLBACK;

PROMPT ===== U INVALID 2: customer that is NEITHER (expect ORA-02290) =====
INSERT INTO SATELLITE_CUSTOMER VALUES (11, 'x@test.com', NULL, NULL);
ROLLBACK;

-- =====================================================================
-- 11. MULTIPLE INHERITANCE  PILOT_SPECIALIST is a subclass of BOTH
--     PILOT_ASTRONAUT and MISSION_SPECIALIST.
--     Implemented by: PK = AstronautID with TWO foreign keys (one per parent).
-- =====================================================================
PROMPT ===== MULTIPLE INHERITANCE VALID: attributes from both parents + own =====
SELECT ps.AstronautID, a.First_Name || ' ' || a.Last_Name AS Astronaut,
       pa.Flight_Hours, ms.Science_Field, ps.Dual_Cert_Date
FROM   PILOT_SPECIALIST ps
JOIN   ASTRONAUT          a  ON a.AstronautID  = ps.AstronautID
JOIN   PILOT_ASTRONAUT    pa ON pa.AstronautID = ps.AstronautID
JOIN   MISSION_SPECIALIST ms ON ms.AstronautID = ps.AstronautID
ORDER  BY ps.AstronautID;

PROMPT ===== MULTIPLE INHERITANCE INVALID: astronaut 1 is a pilot only (expect ORA-02291) =====
INSERT INTO PILOT_SPECIALIST VALUES (1, SYSDATE);
ROLLBACK;

-- =====================================================================
-- EXTRA: weak entity LAUNCH (identifying relationship "has") - good for viva
-- =====================================================================
PROMPT ===== WEAK ENTITY INVALID: launch for non-existent mission (expect ORA-02291) =====
INSERT INTO LAUNCH VALUES (999, 1, SYSDATE, '10:00 UTC', 'Success', 1, 1);
ROLLBACK;

-- =====================================================================
-- EVIDENCE: list every constraint (screenshot for the report)
-- =====================================================================
SELECT table_name, constraint_name, constraint_type
FROM   user_constraints
WHERE  constraint_type IN ('P','R','U','C') AND constraint_name NOT LIKE 'SYS_C%'
ORDER  BY table_name, constraint_type;