
BEGIN
    FOR t IN (SELECT table_name FROM user_tables WHERE table_name IN (
    'ASTRONAUT',
    'ASTRONAUT_NATIONALITY',
    'CONTROL_CENTER',
    'CONTROL_CENTER_CONTACT',
    'DELAYED_LAUNCH',
    'FAILED_LAUNCH',
    'LAUNCH',
    'LAUNCH_SITE',
    'MISSION',
    'MISSION_ASSIGNMENT',
    'MISSION_SPECIALIST',
    'PILOT_ASTRONAUT',
    'PILOT_SPECIALIST',
    'PRIVATE_COMPANY',
    'ROCKET',
    'SATELLITE',
    'SATELLITE_CUSTOMER',
    'SPACE_AGENCY',
    'SUCCESSFUL_LAUNCH',
    'UNIVERSITY'
    )) LOOP
        EXECUTE IMMEDIATE 'DROP TABLE ' || t.table_name || ' CASCADE CONSTRAINTS';
    END LOOP;
END;
/

-- ------------------------------ 1. DDL --------------------------------
-- Total participation (double line in EER)  =>  FK column is NOT NULL.

CREATE TABLE SPACE_AGENCY (
    AgencyID      NUMBER PRIMARY KEY,
    Agency_Name   VARCHAR2(100) NOT NULL,
    Country       VARCHAR2(50)  NOT NULL,
    Founded_Year  NUMBER        NOT NULL,
    CONSTRAINT chk_agency_year CHECK (Founded_Year BETWEEN 1900 AND 2100)
);

-- SPACE_AGENCY manages MISSION (1:M, MISSION total)
CREATE TABLE MISSION (
    MissionID     NUMBER PRIMARY KEY,
    Mission_Name  VARCHAR2(100) NOT NULL,
    Objective     VARCHAR2(200),
    Mission_Type  VARCHAR2(50),
    Start_Date    DATE          NOT NULL,
    Status        VARCHAR2(30)  NOT NULL,
    AgencyID      NUMBER        NOT NULL,
    CONSTRAINT chk_mission_status CHECK (Status IN ('Active', 'Completed', 'Failed')),
    CONSTRAINT fk_mission_agency FOREIGN KEY (AgencyID) REFERENCES SPACE_AGENCY(AgencyID)
);

CREATE TABLE PRIVATE_COMPANY (
    CompanyID     NUMBER PRIMARY KEY,
    Company_Name  VARCHAR2(100) NOT NULL,
    Country       VARCHAR2(50)  NOT NULL
);

CREATE TABLE UNIVERSITY (
    UniversityID     NUMBER PRIMARY KEY,
    University_Name  VARCHAR2(100) NOT NULL,
    Country          VARCHAR2(50)  NOT NULL
);

-- Category (U): each customer is EXACTLY ONE of PRIVATE_COMPANY / UNIVERSITY (total)
CREATE TABLE SATELLITE_CUSTOMER (
    CustomerID     NUMBER PRIMARY KEY,
    Contact_Email  VARCHAR2(100) NOT NULL,
    CompanyID      NUMBER,
    UniversityID   NUMBER,
    CONSTRAINT fk_customer_company    FOREIGN KEY (CompanyID)    REFERENCES PRIVATE_COMPANY(CompanyID),
    CONSTRAINT fk_customer_university FOREIGN KEY (UniversityID) REFERENCES UNIVERSITY(UniversityID),
    CONSTRAINT chk_customer_category CHECK (
        (CompanyID IS NOT NULL AND UniversityID IS NULL) OR
        (CompanyID IS NULL AND UniversityID IS NOT NULL))
);

-- MISSION carries SATELLITE (1:M, SATELLITE total)  |  SATELLITE commissioned by CUSTOMER (M:1, partial)
CREATE TABLE SATELLITE (
    SatelliteID     NUMBER PRIMARY KEY,
    Satellite_Name  VARCHAR2(100) NOT NULL,
    Satellite_Type  VARCHAR2(50)  NOT NULL,
    Weight_kg       NUMBER        NOT NULL,
    Orbit_Type      VARCHAR2(50)  NOT NULL,
    MissionID       NUMBER        NOT NULL,
    CustomerID      NUMBER,
    CONSTRAINT chk_satellite_weight CHECK (Weight_kg > 0),
    CONSTRAINT fk_satellite_mission  FOREIGN KEY (MissionID)  REFERENCES MISSION(MissionID),
    CONSTRAINT fk_satellite_customer FOREIGN KEY (CustomerID) REFERENCES SATELLITE_CUSTOMER(CustomerID)
);

-- SPACE_AGENCY employs ASTRONAUT (1:M, ASTRONAUT total)
-- Astronaut_Name is composite (First_Name + Last_Name).
-- Nationality is MULTIVALUED -> separate table ASTRONAUT_NATIONALITY.
CREATE TABLE ASTRONAUT (
    AstronautID    NUMBER PRIMARY KEY,
    First_Name     VARCHAR2(50) NOT NULL,
    Last_Name      VARCHAR2(50) NOT NULL,
    Date_of_Birth  DATE         NOT NULL,
    Rank           VARCHAR2(50),
    AgencyID       NUMBER       NOT NULL,
    CONSTRAINT chk_astronaut_id CHECK (AstronautID > 0),
    CONSTRAINT fk_astronaut_agency FOREIGN KEY (AgencyID) REFERENCES SPACE_AGENCY(AgencyID)
);

-- Multivalued attribute Nationality
CREATE TABLE ASTRONAUT_NATIONALITY (
    AstronautID  NUMBER       NOT NULL,
    Nationality  VARCHAR2(50) NOT NULL,
    CONSTRAINT pk_astronaut_nat PRIMARY KEY (AstronautID, Nationality),
    CONSTRAINT fk_an_astronaut FOREIGN KEY (AstronautID) REFERENCES ASTRONAUT(AstronautID)
);

CREATE TABLE ROCKET (
    RocketID          NUMBER PRIMARY KEY,
    Rocket_Name       VARCHAR2(100) NOT NULL,
    Manufacturer      VARCHAR2(100) NOT NULL,
    Payload_Capacity  NUMBER        NOT NULL,
    Status            VARCHAR2(30)  NOT NULL,
    CONSTRAINT chk_rocket_capacity CHECK (Payload_Capacity > 0),
    CONSTRAINT chk_rocket_status   CHECK (Status IN ('Active', 'Retired'))
);

-- Contact_No is MULTIVALUED -> separate table CONTROL_CENTER_CONTACT.
CREATE TABLE CONTROL_CENTER (
    CenterID     NUMBER PRIMARY KEY,
    Center_Name  VARCHAR2(100) NOT NULL,
    Staff_Count  NUMBER        NOT NULL,
    CONSTRAINT chk_center_staff CHECK (Staff_Count >= 0)
);

-- Multivalued attribute Contact_No
CREATE TABLE CONTROL_CENTER_CONTACT (
    CenterID    NUMBER       NOT NULL,
    Contact_No  VARCHAR2(30) NOT NULL,
    CONSTRAINT pk_cc_contact PRIMARY KEY (CenterID, Contact_No),
    CONSTRAINT fk_ccc_center FOREIGN KEY (CenterID) REFERENCES CONTROL_CENTER(CenterID)
);

-- LAUNCH_SITE operates CONTROL_CENTER (1:1, total both sides): FK + UNIQUE + NOT NULL
CREATE TABLE LAUNCH_SITE (
    SiteID     NUMBER PRIMARY KEY,
    Site_Name  VARCHAR2(100) NOT NULL,
    Location   VARCHAR2(100) NOT NULL,
    Country    VARCHAR2(50)  NOT NULL,
    CenterID   NUMBER        NOT NULL,
    CONSTRAINT uq_site_center UNIQUE (CenterID),
    CONSTRAINT fk_site_center FOREIGN KEY (CenterID) REFERENCES CONTROL_CENTER(CenterID)
);

-- LAUNCH is a WEAK ENTITY (identifying relationship "has" with MISSION):
-- PK = owner key (MissionID) + partial key (Launch_No).
-- UNIQUE (MissionID, Launch_No, Result) lets the subtype tables point to the
-- launch AND its Result, which makes the subclasses disjoint without triggers.
CREATE TABLE LAUNCH (
    MissionID    NUMBER        NOT NULL,
    Launch_No    NUMBER        NOT NULL,
    Launch_Date  DATE          NOT NULL,
    Launch_Time  VARCHAR2(20)  NOT NULL,
    Result       VARCHAR2(30)  NOT NULL,
    RocketID     NUMBER        NOT NULL,
    SiteID       NUMBER        NOT NULL,
    CONSTRAINT pk_launch PRIMARY KEY (MissionID, Launch_No),
    CONSTRAINT uq_launch_result UNIQUE (MissionID, Launch_No, Result),
    CONSTRAINT chk_launch_result CHECK (Result IN ('Success', 'Failure', 'Delayed')),
    CONSTRAINT fk_launch_mission FOREIGN KEY (MissionID) REFERENCES MISSION(MissionID),
    CONSTRAINT fk_launch_rocket  FOREIGN KEY (RocketID)  REFERENCES ROCKET(RocketID),
    CONSTRAINT fk_launch_site    FOREIGN KEY (SiteID)    REFERENCES LAUNCH_SITE(SiteID)
);

-- Specialization of LAUNCH on Result: disjoint, total (d)
CREATE TABLE SUCCESSFUL_LAUNCH (
    MissionID       NUMBER        NOT NULL,
    Launch_No       NUMBER        NOT NULL,
    Result          VARCHAR2(30)  DEFAULT 'Success' NOT NULL,
    Orbit_Achieved  VARCHAR2(100) NOT NULL,
    CONSTRAINT pk_successful_launch PRIMARY KEY (MissionID, Launch_No),
    CONSTRAINT chk_successful_result CHECK (Result = 'Success'),
    CONSTRAINT fk_successful_launch FOREIGN KEY (MissionID, Launch_No, Result)
        REFERENCES LAUNCH (MissionID, Launch_No, Result)
);

CREATE TABLE FAILED_LAUNCH (
    MissionID      NUMBER        NOT NULL,
    Launch_No      NUMBER        NOT NULL,
    Result         VARCHAR2(30)  DEFAULT 'Failure' NOT NULL,
    Failure_Cause  VARCHAR2(200) NOT NULL,
    CONSTRAINT pk_failed_launch PRIMARY KEY (MissionID, Launch_No),
    CONSTRAINT chk_failed_result CHECK (Result = 'Failure'),
    CONSTRAINT fk_failed_launch FOREIGN KEY (MissionID, Launch_No, Result)
        REFERENCES LAUNCH (MissionID, Launch_No, Result)
);

CREATE TABLE DELAYED_LAUNCH (
    MissionID         NUMBER        NOT NULL,
    Launch_No         NUMBER        NOT NULL,
    Result            VARCHAR2(30)  DEFAULT 'Delayed' NOT NULL,
    Delay_Reason      VARCHAR2(200) NOT NULL,
    Rescheduled_Date  DATE          NOT NULL,
    CONSTRAINT pk_delayed_launch PRIMARY KEY (MissionID, Launch_No),
    CONSTRAINT chk_delayed_result CHECK (Result = 'Delayed'),
    CONSTRAINT fk_delayed_launch FOREIGN KEY (MissionID, Launch_No, Result)
        REFERENCES LAUNCH (MissionID, Launch_No, Result)
);

-- Specialization of ASTRONAUT: overlapping, partial (o)
CREATE TABLE PILOT_ASTRONAUT (
    AstronautID   NUMBER PRIMARY KEY,
    Flight_Hours  NUMBER NOT NULL,
    CONSTRAINT fk_pa_astronaut FOREIGN KEY (AstronautID) REFERENCES ASTRONAUT(AstronautID)
);

CREATE TABLE MISSION_SPECIALIST (
    AstronautID    NUMBER PRIMARY KEY,
    Science_Field  VARCHAR2(100) NOT NULL,
    CONSTRAINT fk_ms_astronaut FOREIGN KEY (AstronautID) REFERENCES ASTRONAUT(AstronautID)
);

-- Multiple inheritance: PILOT_SPECIALIST is under BOTH PILOT_ASTRONAUT and MISSION_SPECIALIST
CREATE TABLE PILOT_SPECIALIST (
    AstronautID     NUMBER PRIMARY KEY,
    Dual_Cert_Date  DATE NOT NULL,
    CONSTRAINT fk_ps_pilot      FOREIGN KEY (AstronautID) REFERENCES PILOT_ASTRONAUT(AstronautID),
    CONSTRAINT fk_ps_specialist FOREIGN KEY (AstronautID) REFERENCES MISSION_SPECIALIST(AstronautID)
);

-- ASTRONAUT assigned to MISSION (M:N) with Role and Assigned_Date
CREATE TABLE MISSION_ASSIGNMENT (
    AstronautID    NUMBER       NOT NULL,
    MissionID      NUMBER       NOT NULL,
    Role           VARCHAR2(50) NOT NULL,
    Assigned_Date  DATE         NOT NULL,
    CONSTRAINT pk_mission_assignment PRIMARY KEY (AstronautID, MissionID),
    CONSTRAINT fk_ma_astronaut FOREIGN KEY (AstronautID) REFERENCES ASTRONAUT(AstronautID),
    CONSTRAINT fk_ma_mission   FOREIGN KEY (MissionID)   REFERENCES MISSION(MissionID)
);

-- ------------------------------ 2. DATA -------------------------------

-- SPACE_AGENCY (10 rows)
INSERT INTO SPACE_AGENCY VALUES (1, 'NASA', 'USA', 1958);
INSERT INTO SPACE_AGENCY VALUES (2, 'European Space Agency', 'France', 1975);
INSERT INTO SPACE_AGENCY VALUES (3, 'ISRO', 'India', 1969);
INSERT INTO SPACE_AGENCY VALUES (4, 'JAXA', 'Japan', 2003);
INSERT INTO SPACE_AGENCY VALUES (5, 'Roscosmos', 'Russia', 1992);
INSERT INTO SPACE_AGENCY VALUES (6, 'CNSA', 'China', 1993);
INSERT INTO SPACE_AGENCY VALUES (7, 'SUPARCO', 'Pakistan', 1961);
INSERT INTO SPACE_AGENCY VALUES (8, 'UAE Space Agency', 'UAE', 2014);
INSERT INTO SPACE_AGENCY VALUES (9, 'Canadian Space Agency', 'Canada', 1989);
INSERT INTO SPACE_AGENCY VALUES (10, 'KARI', 'South Korea', 1989);

-- MISSION (10 rows)
INSERT INTO MISSION VALUES (1, 'Artemis II', 'Crewed flyby test of Orion around the Moon', 'Lunar Exploration', TO_DATE('2026-04-01', 'YYYY-MM-DD'), 'Completed', 1);
INSERT INTO MISSION VALUES (2, 'Chandrayaan-3', 'Soft landing near the lunar south pole', 'Lunar Exploration', TO_DATE('2023-07-14', 'YYYY-MM-DD'), 'Completed', 3);
INSERT INTO MISSION VALUES (3, 'Hayabusa2', 'Asteroid sample return from Ryugu', 'Asteroid Exploration', TO_DATE('2014-12-03', 'YYYY-MM-DD'), 'Completed', 4);
INSERT INTO MISSION VALUES (4, 'RADARSAT Constellation', 'Earth observation and maritime surveillance', 'Earth Observation', TO_DATE('2019-06-12', 'YYYY-MM-DD'), 'Active', 9);
INSERT INTO MISSION VALUES (5, 'Chang''e-5', 'Collect and return lunar samples', 'Lunar Exploration', TO_DATE('2020-11-23', 'YYYY-MM-DD'), 'Completed', 6);
INSERT INTO MISSION VALUES (6, 'Hope Probe', 'Study the Martian atmosphere', 'Planetary Science', TO_DATE('2020-07-20', 'YYYY-MM-DD'), 'Active', 8);
INSERT INTO MISSION VALUES (7, 'ExoMars TGO', 'Trace gas detection in Mars atmosphere', 'Planetary Science', TO_DATE('2016-03-14', 'YYYY-MM-DD'), 'Active', 2);
INSERT INTO MISSION VALUES (8, 'PRSS-1', 'Remote sensing satellite deployment', 'Earth Observation', TO_DATE('2018-07-09', 'YYYY-MM-DD'), 'Completed', 7);
INSERT INTO MISSION VALUES (9, 'Danuri KPLO', 'Lunar orbiter for mapping and science', 'Lunar Exploration', TO_DATE('2022-08-04', 'YYYY-MM-DD'), 'Active', 10);
INSERT INTO MISSION VALUES (10, 'Luna-25', 'Lunar lander mission to the south pole', 'Lunar Exploration', TO_DATE('2023-08-10', 'YYYY-MM-DD'), 'Failed', 5);

-- PRIVATE_COMPANY (10 rows)
INSERT INTO PRIVATE_COMPANY VALUES (1, 'SpaceX', 'USA');
INSERT INTO PRIVATE_COMPANY VALUES (2, 'Blue Origin', 'USA');
INSERT INTO PRIVATE_COMPANY VALUES (3, 'Rocket Lab', 'New Zealand');
INSERT INTO PRIVATE_COMPANY VALUES (4, 'Arianespace', 'France');
INSERT INTO PRIVATE_COMPANY VALUES (5, 'Virgin Galactic', 'USA');
INSERT INTO PRIVATE_COMPANY VALUES (6, 'Relativity Space', 'USA');
INSERT INTO PRIVATE_COMPANY VALUES (7, 'Firefly Aerospace', 'USA');
INSERT INTO PRIVATE_COMPANY VALUES (8, 'NewSpace India Limited', 'India');
INSERT INTO PRIVATE_COMPANY VALUES (9, 'Mitsubishi Heavy Industries', 'Japan');
INSERT INTO PRIVATE_COMPANY VALUES (10, 'Planet Labs', 'USA');

-- UNIVERSITY (10 rows)
INSERT INTO UNIVERSITY VALUES (1, 'Massachusetts Institute of Technology', 'USA');
INSERT INTO UNIVERSITY VALUES (2, 'Stanford University', 'USA');
INSERT INTO UNIVERSITY VALUES (3, 'California Institute of Technology', 'USA');
INSERT INTO UNIVERSITY VALUES (4, 'University of Tokyo', 'Japan');
INSERT INTO UNIVERSITY VALUES (5, 'IIT Bombay', 'India');
INSERT INTO UNIVERSITY VALUES (6, 'NUST Islamabad', 'Pakistan');
INSERT INTO UNIVERSITY VALUES (7, 'TU Delft', 'Netherlands');
INSERT INTO UNIVERSITY VALUES (8, 'Imperial College London', 'UK');
INSERT INTO UNIVERSITY VALUES (9, 'Tsinghua University', 'China');
INSERT INTO UNIVERSITY VALUES (10, 'ETH Zurich', 'Switzerland');

-- SATELLITE_CUSTOMER (10 rows): exactly one of CompanyID / UniversityID is filled
INSERT INTO SATELLITE_CUSTOMER VALUES (1, 'contact@caltech-sat.example.edu', NULL, 3);
INSERT INTO SATELLITE_CUSTOMER VALUES (2, 'orders@tudelft-sat.example.nl', NULL, 7);
INSERT INTO SATELLITE_CUSTOMER VALUES (3, 'sales@iitb-sat.example.in', NULL, 5);
INSERT INTO SATELLITE_CUSTOMER VALUES (4, 'info@utokyo-sat.example.jp', NULL, 4);
INSERT INTO SATELLITE_CUSTOMER VALUES (5, 'desk@arianespace-sat.example.fr', 4, NULL);
INSERT INTO SATELLITE_CUSTOMER VALUES (6, 'hello@spacex-sat.example.com', 1, NULL);
INSERT INTO SATELLITE_CUSTOMER VALUES (7, 'support@planet-sat.example.com', 10, NULL);
INSERT INTO SATELLITE_CUSTOMER VALUES (8, 'admin@nust-sat.example.pk', NULL, 6);
INSERT INTO SATELLITE_CUSTOMER VALUES (9, 'cust@rocketlab-sat.example.nz', 3, NULL);
INSERT INTO SATELLITE_CUSTOMER VALUES (10, 'team@mit-sat.example.edu', NULL, 1);

-- SATELLITE (10 rows): MissionID and CustomerID
INSERT INTO SATELLITE VALUES (1, 'Hubble Space Telescope', 'Observatory', 11110, 'LEO', 1, 1);
INSERT INTO SATELLITE VALUES (2, 'GPS III SV01', 'Navigation', 3880, 'MEO', 2, 2);
INSERT INTO SATELLITE VALUES (3, 'Sentinel-2A', 'Earth Observation', 1140, 'SSO', 3, 3);
INSERT INTO SATELLITE VALUES (4, 'INSAT-3DR', 'Weather', 2211, 'GEO', 4, 4);
INSERT INTO SATELLITE VALUES (5, 'Himawari-8', 'Weather', 3500, 'GEO', 5, 5);
INSERT INTO SATELLITE VALUES (6, 'Gaofen-4', 'Earth Observation', 4600, 'GEO', 6, 6);
INSERT INTO SATELLITE VALUES (7, 'PakSat-MM1', 'Communication', 5100, 'GEO', 7, 7);
INSERT INTO SATELLITE VALUES (8, 'Starlink v1.5', 'Communication', 306, 'LEO', 8, 8);
INSERT INTO SATELLITE VALUES (9, 'Landsat 9', 'Earth Observation', 2711, 'SSO', 9, 9);
INSERT INTO SATELLITE VALUES (10, 'KOMPSAT-5', 'Earth Observation', 1400, 'SSO', 10, 10);

-- ASTRONAUT (30 rows): AgencyID = employing agency
INSERT INTO ASTRONAUT VALUES (1, 'Ethan', 'Carter', TO_DATE('1975-01-01', 'YYYY-MM-DD'), 'Colonel', 1);
INSERT INTO ASTRONAUT VALUES (2, 'Sara', 'Mitchell', TO_DATE('1976-06-08', 'YYYY-MM-DD'), 'Commander', 1);
INSERT INTO ASTRONAUT VALUES (3, 'Rohan', 'Sharma', TO_DATE('1977-11-15', 'YYYY-MM-DD'), 'Captain', 3);
INSERT INTO ASTRONAUT VALUES (4, 'Yuki', 'Tanaka', TO_DATE('1978-04-22', 'YYYY-MM-DD'), 'Major', 4);
INSERT INTO ASTRONAUT VALUES (5, 'Ivan', 'Petrov', TO_DATE('1979-09-02', 'YYYY-MM-DD'), 'Lieutenant', 5);
INSERT INTO ASTRONAUT VALUES (6, 'Li', 'Zhang', TO_DATE('1980-02-09', 'YYYY-MM-DD'), 'Colonel', 6);
INSERT INTO ASTRONAUT VALUES (7, 'Ahmed', 'Raza', TO_DATE('1981-07-16', 'YYYY-MM-DD'), 'Commander', 7);
INSERT INTO ASTRONAUT VALUES (8, 'Omar', 'Al Mansoori', TO_DATE('1982-12-23', 'YYYY-MM-DD'), 'Captain', 8);
INSERT INTO ASTRONAUT VALUES (9, 'Emily', 'Tremblay', TO_DATE('1983-05-03', 'YYYY-MM-DD'), 'Major', 9);
INSERT INTO ASTRONAUT VALUES (10, 'Min-jun', 'Park', TO_DATE('1984-10-10', 'YYYY-MM-DD'), 'Lieutenant', 10);
INSERT INTO ASTRONAUT VALUES (11, 'Noah', 'Brooks', TO_DATE('1985-03-17', 'YYYY-MM-DD'), 'Colonel', 1);
INSERT INTO ASTRONAUT VALUES (12, 'Priya', 'Nair', TO_DATE('1986-08-24', 'YYYY-MM-DD'), 'Commander', 3);
INSERT INTO ASTRONAUT VALUES (13, 'Hana', 'Sato', TO_DATE('1987-01-04', 'YYYY-MM-DD'), 'Captain', 4);
INSERT INTO ASTRONAUT VALUES (14, 'Dmitri', 'Volkov', TO_DATE('1988-06-11', 'YYYY-MM-DD'), 'Major', 5);
INSERT INTO ASTRONAUT VALUES (15, 'Wei', 'Liu', TO_DATE('1989-11-18', 'YYYY-MM-DD'), 'Lieutenant', 6);
INSERT INTO ASTRONAUT VALUES (16, 'Fatima', 'Khan', TO_DATE('1975-04-25', 'YYYY-MM-DD'), 'Colonel', 7);
INSERT INTO ASTRONAUT VALUES (17, 'Khalid', 'Hassan', TO_DATE('1976-09-05', 'YYYY-MM-DD'), 'Commander', 8);
INSERT INTO ASTRONAUT VALUES (18, 'Claire', 'Dubois', TO_DATE('1977-02-12', 'YYYY-MM-DD'), 'Captain', 2);
INSERT INTO ASTRONAUT VALUES (19, 'Jin', 'Kim', TO_DATE('1978-07-19', 'YYYY-MM-DD'), 'Major', 10);
INSERT INTO ASTRONAUT VALUES (20, 'Lucas', 'Meyer', TO_DATE('1979-12-26', 'YYYY-MM-DD'), 'Lieutenant', 2);
INSERT INTO ASTRONAUT VALUES (21, 'Aiden', 'Foster', TO_DATE('1980-05-06', 'YYYY-MM-DD'), 'Colonel', 1);
INSERT INTO ASTRONAUT VALUES (22, 'Anika', 'Verma', TO_DATE('1981-10-13', 'YYYY-MM-DD'), 'Commander', 3);
INSERT INTO ASTRONAUT VALUES (23, 'Kenji', 'Mori', TO_DATE('1982-03-20', 'YYYY-MM-DD'), 'Captain', 4);
INSERT INTO ASTRONAUT VALUES (24, 'Olga', 'Smirnova', TO_DATE('1983-08-27', 'YYYY-MM-DD'), 'Major', 5);
INSERT INTO ASTRONAUT VALUES (25, 'Chen', 'Huang', TO_DATE('1984-01-07', 'YYYY-MM-DD'), 'Lieutenant', 6);
INSERT INTO ASTRONAUT VALUES (26, 'Zara', 'Malik', TO_DATE('1985-06-14', 'YYYY-MM-DD'), 'Colonel', 7);
INSERT INTO ASTRONAUT VALUES (27, 'Hamza', 'Qureshi', TO_DATE('1986-11-21', 'YYYY-MM-DD'), 'Commander', 7);
INSERT INTO ASTRONAUT VALUES (28, 'Sophie', 'Laurent', TO_DATE('1987-04-01', 'YYYY-MM-DD'), 'Captain', 2);
INSERT INTO ASTRONAUT VALUES (29, 'Ji-woo', 'Choi', TO_DATE('1988-09-08', 'YYYY-MM-DD'), 'Major', 10);
INSERT INTO ASTRONAUT VALUES (30, 'Mateo', 'Rossi', TO_DATE('1989-02-15', 'YYYY-MM-DD'), 'Lieutenant', 2);

-- ASTRONAUT_NATIONALITY (multivalued: every astronaut + 4 dual nationals)
INSERT INTO ASTRONAUT_NATIONALITY VALUES (1, 'American');
INSERT INTO ASTRONAUT_NATIONALITY VALUES (2, 'American');
INSERT INTO ASTRONAUT_NATIONALITY VALUES (3, 'Indian');
INSERT INTO ASTRONAUT_NATIONALITY VALUES (4, 'Japanese');
INSERT INTO ASTRONAUT_NATIONALITY VALUES (5, 'Russian');
INSERT INTO ASTRONAUT_NATIONALITY VALUES (6, 'Chinese');
INSERT INTO ASTRONAUT_NATIONALITY VALUES (7, 'Pakistani');
INSERT INTO ASTRONAUT_NATIONALITY VALUES (8, 'Emirati');
INSERT INTO ASTRONAUT_NATIONALITY VALUES (9, 'Canadian');
INSERT INTO ASTRONAUT_NATIONALITY VALUES (10, 'South Korean');
INSERT INTO ASTRONAUT_NATIONALITY VALUES (11, 'American');
INSERT INTO ASTRONAUT_NATIONALITY VALUES (12, 'Indian');
INSERT INTO ASTRONAUT_NATIONALITY VALUES (13, 'Japanese');
INSERT INTO ASTRONAUT_NATIONALITY VALUES (14, 'Russian');
INSERT INTO ASTRONAUT_NATIONALITY VALUES (15, 'Chinese');
INSERT INTO ASTRONAUT_NATIONALITY VALUES (16, 'Pakistani');
INSERT INTO ASTRONAUT_NATIONALITY VALUES (17, 'Emirati');
INSERT INTO ASTRONAUT_NATIONALITY VALUES (18, 'French');
INSERT INTO ASTRONAUT_NATIONALITY VALUES (19, 'South Korean');
INSERT INTO ASTRONAUT_NATIONALITY VALUES (20, 'Swiss');
INSERT INTO ASTRONAUT_NATIONALITY VALUES (21, 'American');
INSERT INTO ASTRONAUT_NATIONALITY VALUES (22, 'Indian');
INSERT INTO ASTRONAUT_NATIONALITY VALUES (23, 'Japanese');
INSERT INTO ASTRONAUT_NATIONALITY VALUES (24, 'Russian');
INSERT INTO ASTRONAUT_NATIONALITY VALUES (25, 'Chinese');
INSERT INTO ASTRONAUT_NATIONALITY VALUES (26, 'Pakistani');
INSERT INTO ASTRONAUT_NATIONALITY VALUES (27, 'Pakistani');
INSERT INTO ASTRONAUT_NATIONALITY VALUES (28, 'French');
INSERT INTO ASTRONAUT_NATIONALITY VALUES (29, 'South Korean');
INSERT INTO ASTRONAUT_NATIONALITY VALUES (30, 'Italian');
INSERT INTO ASTRONAUT_NATIONALITY VALUES (1, 'Canadian');
INSERT INTO ASTRONAUT_NATIONALITY VALUES (7, 'British');
INSERT INTO ASTRONAUT_NATIONALITY VALUES (18, 'Belgian');
INSERT INTO ASTRONAUT_NATIONALITY VALUES (24, 'Ukrainian');

-- PILOT_ASTRONAUT (astronauts 1-10 pilots, 21-30 are also pilot-specialists) (20 rows)
INSERT INTO PILOT_ASTRONAUT VALUES (1, 3200);
INSERT INTO PILOT_ASTRONAUT VALUES (2, 2850);
INSERT INTO PILOT_ASTRONAUT VALUES (3, 4100);
INSERT INTO PILOT_ASTRONAUT VALUES (4, 1900);
INSERT INTO PILOT_ASTRONAUT VALUES (5, 3600);
INSERT INTO PILOT_ASTRONAUT VALUES (6, 2400);
INSERT INTO PILOT_ASTRONAUT VALUES (7, 5200);
INSERT INTO PILOT_ASTRONAUT VALUES (8, 2750);
INSERT INTO PILOT_ASTRONAUT VALUES (9, 3050);
INSERT INTO PILOT_ASTRONAUT VALUES (10, 1800);
INSERT INTO PILOT_ASTRONAUT VALUES (21, 2100);
INSERT INTO PILOT_ASTRONAUT VALUES (22, 2300);
INSERT INTO PILOT_ASTRONAUT VALUES (23, 2600);
INSERT INTO PILOT_ASTRONAUT VALUES (24, 2000);
INSERT INTO PILOT_ASTRONAUT VALUES (25, 2900);
INSERT INTO PILOT_ASTRONAUT VALUES (26, 3100);
INSERT INTO PILOT_ASTRONAUT VALUES (27, 2200);
INSERT INTO PILOT_ASTRONAUT VALUES (28, 2500);
INSERT INTO PILOT_ASTRONAUT VALUES (29, 2800);
INSERT INTO PILOT_ASTRONAUT VALUES (30, 1950);

-- MISSION_SPECIALIST (astronauts 11-20 specialists, 21-30 are also pilot-specialists) (20 rows)
INSERT INTO MISSION_SPECIALIST VALUES (11, 'Astrophysics');
INSERT INTO MISSION_SPECIALIST VALUES (12, 'Geology');
INSERT INTO MISSION_SPECIALIST VALUES (13, 'Biology');
INSERT INTO MISSION_SPECIALIST VALUES (14, 'Chemistry');
INSERT INTO MISSION_SPECIALIST VALUES (15, 'Materials Science');
INSERT INTO MISSION_SPECIALIST VALUES (16, 'Medicine');
INSERT INTO MISSION_SPECIALIST VALUES (17, 'Atmospheric Science');
INSERT INTO MISSION_SPECIALIST VALUES (18, 'Robotics');
INSERT INTO MISSION_SPECIALIST VALUES (19, 'Oceanography');
INSERT INTO MISSION_SPECIALIST VALUES (20, 'Physics');
INSERT INTO MISSION_SPECIALIST VALUES (21, 'Astrophysics');
INSERT INTO MISSION_SPECIALIST VALUES (22, 'Geology');
INSERT INTO MISSION_SPECIALIST VALUES (23, 'Biology');
INSERT INTO MISSION_SPECIALIST VALUES (24, 'Chemistry');
INSERT INTO MISSION_SPECIALIST VALUES (25, 'Materials Science');
INSERT INTO MISSION_SPECIALIST VALUES (26, 'Medicine');
INSERT INTO MISSION_SPECIALIST VALUES (27, 'Atmospheric Science');
INSERT INTO MISSION_SPECIALIST VALUES (28, 'Robotics');
INSERT INTO MISSION_SPECIALIST VALUES (29, 'Oceanography');
INSERT INTO MISSION_SPECIALIST VALUES (30, 'Physics');

-- PILOT_SPECIALIST (10 rows): exists in BOTH parent tables
INSERT INTO PILOT_SPECIALIST VALUES (21, TO_DATE('2012-01-10', 'YYYY-MM-DD'));
INSERT INTO PILOT_SPECIALIST VALUES (22, TO_DATE('2013-02-11', 'YYYY-MM-DD'));
INSERT INTO PILOT_SPECIALIST VALUES (23, TO_DATE('2014-03-12', 'YYYY-MM-DD'));
INSERT INTO PILOT_SPECIALIST VALUES (24, TO_DATE('2015-04-13', 'YYYY-MM-DD'));
INSERT INTO PILOT_SPECIALIST VALUES (25, TO_DATE('2016-05-14', 'YYYY-MM-DD'));
INSERT INTO PILOT_SPECIALIST VALUES (26, TO_DATE('2017-06-15', 'YYYY-MM-DD'));
INSERT INTO PILOT_SPECIALIST VALUES (27, TO_DATE('2018-07-16', 'YYYY-MM-DD'));
INSERT INTO PILOT_SPECIALIST VALUES (28, TO_DATE('2019-08-17', 'YYYY-MM-DD'));
INSERT INTO PILOT_SPECIALIST VALUES (29, TO_DATE('2020-09-18', 'YYYY-MM-DD'));
INSERT INTO PILOT_SPECIALIST VALUES (30, TO_DATE('2021-01-10', 'YYYY-MM-DD'));

-- ROCKET (10 rows)
INSERT INTO ROCKET VALUES (1, 'Falcon 9', 'SpaceX', 22800, 'Active');
INSERT INTO ROCKET VALUES (2, 'Falcon Heavy', 'SpaceX', 63800, 'Active');
INSERT INTO ROCKET VALUES (3, 'Saturn V', 'Boeing / NASA', 140000, 'Retired');
INSERT INTO ROCKET VALUES (4, 'SLS Block 1', 'Boeing', 95000, 'Active');
INSERT INTO ROCKET VALUES (5, 'Ariane 5', 'ArianeGroup', 21000, 'Retired');
INSERT INTO ROCKET VALUES (6, 'Soyuz-2.1b', 'Progress Rocket Space Centre', 8200, 'Active');
INSERT INTO ROCKET VALUES (7, 'Long March 5', 'CASC', 25000, 'Active');
INSERT INTO ROCKET VALUES (8, 'PSLV', 'ISRO', 3800, 'Active');
INSERT INTO ROCKET VALUES (9, 'H-IIA', 'Mitsubishi Heavy Industries', 10000, 'Retired');
INSERT INTO ROCKET VALUES (10, 'Electron', 'Rocket Lab', 300, 'Active');

-- CONTROL_CENTER (10 rows)
INSERT INTO CONTROL_CENTER VALUES (1, 'Mission Control Houston', 1500);
INSERT INTO CONTROL_CENTER VALUES (2, 'Kennedy Launch Control', 900);
INSERT INTO CONTROL_CENTER VALUES (3, 'ESOC Darmstadt', 700);
INSERT INTO CONTROL_CENTER VALUES (4, 'ISTRAC Bengaluru', 650);
INSERT INTO CONTROL_CENTER VALUES (5, 'Tsukuba Space Center', 800);
INSERT INTO CONTROL_CENTER VALUES (6, 'Moscow Mission Control', 1100);
INSERT INTO CONTROL_CENTER VALUES (7, 'Beijing Aerospace Command', 1300);
INSERT INTO CONTROL_CENTER VALUES (8, 'SUPARCO Ground Station', 400);
INSERT INTO CONTROL_CENTER VALUES (9, 'Mohammed Bin Rashid Space Centre', 600);
INSERT INTO CONTROL_CENTER VALUES (10, 'KARI Daejeon Control', 500);

-- CONTROL_CENTER_CONTACT (multivalued Contact_No: 10 main numbers + 3 extra)
INSERT INTO CONTROL_CENTER_CONTACT VALUES (1, '+1-555-0101');
INSERT INTO CONTROL_CENTER_CONTACT VALUES (2, '+1-555-0102');
INSERT INTO CONTROL_CENTER_CONTACT VALUES (3, '+49-555-0103');
INSERT INTO CONTROL_CENTER_CONTACT VALUES (4, '+91-555-0104');
INSERT INTO CONTROL_CENTER_CONTACT VALUES (5, '+81-555-0105');
INSERT INTO CONTROL_CENTER_CONTACT VALUES (6, '+7-555-0106');
INSERT INTO CONTROL_CENTER_CONTACT VALUES (7, '+86-555-0107');
INSERT INTO CONTROL_CENTER_CONTACT VALUES (8, '+92-555-0108');
INSERT INTO CONTROL_CENTER_CONTACT VALUES (9, '+971-555-0109');
INSERT INTO CONTROL_CENTER_CONTACT VALUES (10, '+82-555-0110');
INSERT INTO CONTROL_CENTER_CONTACT VALUES (1, '+1-555-0201');
INSERT INTO CONTROL_CENTER_CONTACT VALUES (2, '+1-555-0202');
INSERT INTO CONTROL_CENTER_CONTACT VALUES (3, '+49-555-0203');

-- LAUNCH_SITE (10 rows): each site operates exactly one control center (CenterID = SiteID)
INSERT INTO LAUNCH_SITE VALUES (1, 'Kennedy Space Center LC-39A', 'Florida', 'USA', 1);
INSERT INTO LAUNCH_SITE VALUES (2, 'Cape Canaveral SFS SLC-40', 'Florida', 'USA', 2);
INSERT INTO LAUNCH_SITE VALUES (3, 'Vandenberg SFB SLC-4E', 'California', 'USA', 3);
INSERT INTO LAUNCH_SITE VALUES (4, 'Baikonur Cosmodrome', 'Baikonur', 'Kazakhstan', 4);
INSERT INTO LAUNCH_SITE VALUES (5, 'Guiana Space Centre', 'Kourou', 'French Guiana', 5);
INSERT INTO LAUNCH_SITE VALUES (6, 'Satish Dhawan Space Centre', 'Sriharikota', 'India', 6);
INSERT INTO LAUNCH_SITE VALUES (7, 'Tanegashima Space Center', 'Kagoshima', 'Japan', 7);
INSERT INTO LAUNCH_SITE VALUES (8, 'Jiuquan Satellite Launch Center', 'Gansu', 'China', 8);
INSERT INTO LAUNCH_SITE VALUES (9, 'Wenchang Space Launch Site', 'Hainan', 'China', 9);
INSERT INTO LAUNCH_SITE VALUES (10, 'Rocket Lab LC-1', 'Mahia Peninsula', 'New Zealand', 10);

-- LAUNCH (30 rows): Launch_No is the partial key (1-3 inside each mission); all dates are on/after the mission Start_Date
INSERT INTO LAUNCH VALUES (1, 1, TO_DATE('2026-04-01', 'YYYY-MM-DD'), '17:55 UTC', 'Success', 4, 1);
INSERT INTO LAUNCH VALUES (1, 2, TO_DATE('2026-04-23', 'YYYY-MM-DD'), '03:20 UTC', 'Failure', 4, 1);
INSERT INTO LAUNCH VALUES (1, 3, TO_DATE('2026-05-18', 'YYYY-MM-DD'), '06:15 UTC', 'Delayed', 4, 1);
INSERT INTO LAUNCH VALUES (2, 1, TO_DATE('2023-07-14', 'YYYY-MM-DD'), '20:10 UTC', 'Success', 8, 6);
INSERT INTO LAUNCH VALUES (2, 2, TO_DATE('2023-08-06', 'YYYY-MM-DD'), '05:00 UTC', 'Failure', 8, 6);
INSERT INTO LAUNCH VALUES (2, 3, TO_DATE('2023-09-01', 'YYYY-MM-DD'), '09:40 UTC', 'Delayed', 8, 6);
INSERT INTO LAUNCH VALUES (3, 1, TO_DATE('2014-12-03', 'YYYY-MM-DD'), '23:45 UTC', 'Success', 9, 7);
INSERT INTO LAUNCH VALUES (3, 2, TO_DATE('2014-12-27', 'YYYY-MM-DD'), '11:25 UTC', 'Failure', 9, 7);
INSERT INTO LAUNCH VALUES (3, 3, TO_DATE('2015-01-23', 'YYYY-MM-DD'), '12:05 UTC', 'Delayed', 9, 7);
INSERT INTO LAUNCH VALUES (4, 1, TO_DATE('2019-06-12', 'YYYY-MM-DD'), '03:20 UTC', 'Success', 1, 3);
INSERT INTO LAUNCH VALUES (4, 2, TO_DATE('2019-07-07', 'YYYY-MM-DD'), '06:15 UTC', 'Failure', 1, 3);
INSERT INTO LAUNCH VALUES (4, 3, TO_DATE('2019-08-04', 'YYYY-MM-DD'), '14:30 UTC', 'Delayed', 1, 3);
INSERT INTO LAUNCH VALUES (5, 1, TO_DATE('2020-11-23', 'YYYY-MM-DD'), '05:00 UTC', 'Success', 7, 9);
INSERT INTO LAUNCH VALUES (5, 2, TO_DATE('2020-12-19', 'YYYY-MM-DD'), '09:40 UTC', 'Failure', 7, 9);
INSERT INTO LAUNCH VALUES (5, 3, TO_DATE('2021-01-17', 'YYYY-MM-DD'), '17:55 UTC', 'Delayed', 7, 9);
INSERT INTO LAUNCH VALUES (6, 1, TO_DATE('2020-07-20', 'YYYY-MM-DD'), '11:25 UTC', 'Success', 9, 7);
INSERT INTO LAUNCH VALUES (6, 2, TO_DATE('2020-08-16', 'YYYY-MM-DD'), '12:05 UTC', 'Failure', 9, 7);
INSERT INTO LAUNCH VALUES (6, 3, TO_DATE('2020-09-15', 'YYYY-MM-DD'), '20:10 UTC', 'Delayed', 9, 7);
INSERT INTO LAUNCH VALUES (7, 1, TO_DATE('2016-03-14', 'YYYY-MM-DD'), '06:15 UTC', 'Success', 6, 4);
INSERT INTO LAUNCH VALUES (7, 2, TO_DATE('2016-04-11', 'YYYY-MM-DD'), '14:30 UTC', 'Failure', 6, 4);
INSERT INTO LAUNCH VALUES (7, 3, TO_DATE('2016-05-12', 'YYYY-MM-DD'), '23:45 UTC', 'Delayed', 6, 4);
INSERT INTO LAUNCH VALUES (8, 1, TO_DATE('2018-07-09', 'YYYY-MM-DD'), '09:40 UTC', 'Success', 7, 8);
INSERT INTO LAUNCH VALUES (8, 2, TO_DATE('2018-08-07', 'YYYY-MM-DD'), '17:55 UTC', 'Failure', 7, 8);
INSERT INTO LAUNCH VALUES (8, 3, TO_DATE('2018-09-08', 'YYYY-MM-DD'), '03:20 UTC', 'Delayed', 7, 8);
INSERT INTO LAUNCH VALUES (9, 1, TO_DATE('2022-08-04', 'YYYY-MM-DD'), '12:05 UTC', 'Success', 1, 2);
INSERT INTO LAUNCH VALUES (9, 2, TO_DATE('2022-09-03', 'YYYY-MM-DD'), '20:10 UTC', 'Failure', 1, 2);
INSERT INTO LAUNCH VALUES (9, 3, TO_DATE('2022-10-06', 'YYYY-MM-DD'), '05:00 UTC', 'Delayed', 1, 2);
INSERT INTO LAUNCH VALUES (10, 1, TO_DATE('2023-08-10', 'YYYY-MM-DD'), '14:30 UTC', 'Success', 6, 4);
INSERT INTO LAUNCH VALUES (10, 2, TO_DATE('2023-09-10', 'YYYY-MM-DD'), '23:45 UTC', 'Failure', 6, 4);
INSERT INTO LAUNCH VALUES (10, 3, TO_DATE('2023-10-14', 'YYYY-MM-DD'), '11:25 UTC', 'Delayed', 6, 4);

-- SUCCESSFUL_LAUNCH (10 rows)
INSERT INTO SUCCESSFUL_LAUNCH (MissionID, Launch_No, Orbit_Achieved) VALUES (1, 1, 'Trans-Lunar Injection');
INSERT INTO SUCCESSFUL_LAUNCH (MissionID, Launch_No, Orbit_Achieved) VALUES (2, 1, 'Lunar Orbit');
INSERT INTO SUCCESSFUL_LAUNCH (MissionID, Launch_No, Orbit_Achieved) VALUES (3, 1, 'Heliocentric Orbit');
INSERT INTO SUCCESSFUL_LAUNCH (MissionID, Launch_No, Orbit_Achieved) VALUES (4, 1, 'Sun-Synchronous Orbit (600 km)');
INSERT INTO SUCCESSFUL_LAUNCH (MissionID, Launch_No, Orbit_Achieved) VALUES (5, 1, 'Trans-Lunar Injection');
INSERT INTO SUCCESSFUL_LAUNCH (MissionID, Launch_No, Orbit_Achieved) VALUES (6, 1, 'Mars Transfer Orbit');
INSERT INTO SUCCESSFUL_LAUNCH (MissionID, Launch_No, Orbit_Achieved) VALUES (7, 1, 'Mars Transfer Orbit');
INSERT INTO SUCCESSFUL_LAUNCH (MissionID, Launch_No, Orbit_Achieved) VALUES (8, 1, 'Sun-Synchronous Orbit (700 km)');
INSERT INTO SUCCESSFUL_LAUNCH (MissionID, Launch_No, Orbit_Achieved) VALUES (9, 1, 'Lunar Orbit');
INSERT INTO SUCCESSFUL_LAUNCH (MissionID, Launch_No, Orbit_Achieved) VALUES (10, 1, 'Trans-Lunar Injection');

-- FAILED_LAUNCH (10 rows)
INSERT INTO FAILED_LAUNCH (MissionID, Launch_No, Failure_Cause) VALUES (1, 2, 'First stage engine anomaly');
INSERT INTO FAILED_LAUNCH (MissionID, Launch_No, Failure_Cause) VALUES (2, 2, 'Guidance software fault');
INSERT INTO FAILED_LAUNCH (MissionID, Launch_No, Failure_Cause) VALUES (3, 2, 'Fuel line leak');
INSERT INTO FAILED_LAUNCH (MissionID, Launch_No, Failure_Cause) VALUES (4, 2, 'Stage separation failure');
INSERT INTO FAILED_LAUNCH (MissionID, Launch_No, Failure_Cause) VALUES (5, 2, 'Turbopump failure');
INSERT INTO FAILED_LAUNCH (MissionID, Launch_No, Failure_Cause) VALUES (6, 2, 'Fairing separation failure');
INSERT INTO FAILED_LAUNCH (MissionID, Launch_No, Failure_Cause) VALUES (7, 2, 'Loss of telemetry');
INSERT INTO FAILED_LAUNCH (MissionID, Launch_No, Failure_Cause) VALUES (8, 2, 'Second stage ignition failure');
INSERT INTO FAILED_LAUNCH (MissionID, Launch_No, Failure_Cause) VALUES (9, 2, 'Structural failure under load');
INSERT INTO FAILED_LAUNCH (MissionID, Launch_No, Failure_Cause) VALUES (10, 2, 'Avionics power loss');

-- DELAYED_LAUNCH (10 rows)
INSERT INTO DELAYED_LAUNCH (MissionID, Launch_No, Delay_Reason, Rescheduled_Date) VALUES (1, 3, 'Adverse weather conditions', TO_DATE('2026-05-26', 'YYYY-MM-DD'));
INSERT INTO DELAYED_LAUNCH (MissionID, Launch_No, Delay_Reason, Rescheduled_Date) VALUES (2, 3, 'Technical inspection of fuel system', TO_DATE('2023-09-10', 'YYYY-MM-DD'));
INSERT INTO DELAYED_LAUNCH (MissionID, Launch_No, Delay_Reason, Rescheduled_Date) VALUES (3, 3, 'Range safety issue', TO_DATE('2015-02-02', 'YYYY-MM-DD'));
INSERT INTO DELAYED_LAUNCH (MissionID, Launch_No, Delay_Reason, Rescheduled_Date) VALUES (4, 3, 'Payload readiness delay', TO_DATE('2019-08-15', 'YYYY-MM-DD'));
INSERT INTO DELAYED_LAUNCH (MissionID, Launch_No, Delay_Reason, Rescheduled_Date) VALUES (5, 3, 'Ground equipment fault', TO_DATE('2021-01-29', 'YYYY-MM-DD'));
INSERT INTO DELAYED_LAUNCH (MissionID, Launch_No, Delay_Reason, Rescheduled_Date) VALUES (6, 3, 'Upper winds exceeded limits', TO_DATE('2020-09-28', 'YYYY-MM-DD'));
INSERT INTO DELAYED_LAUNCH (MissionID, Launch_No, Delay_Reason, Rescheduled_Date) VALUES (7, 3, 'Late sensor calibration', TO_DATE('2016-05-26', 'YYYY-MM-DD'));
INSERT INTO DELAYED_LAUNCH (MissionID, Launch_No, Delay_Reason, Rescheduled_Date) VALUES (8, 3, 'Regulatory approval pending', TO_DATE('2018-09-23', 'YYYY-MM-DD'));
INSERT INTO DELAYED_LAUNCH (MissionID, Launch_No, Delay_Reason, Rescheduled_Date) VALUES (9, 3, 'Crew medical hold', TO_DATE('2022-10-22', 'YYYY-MM-DD'));
INSERT INTO DELAYED_LAUNCH (MissionID, Launch_No, Delay_Reason, Rescheduled_Date) VALUES (10, 3, 'Tracking station outage', TO_DATE('2023-10-31', 'YYYY-MM-DD'));

-- MISSION_ASSIGNMENT (18 rows): assignment dates are before the mission Start_Date
INSERT INTO MISSION_ASSIGNMENT VALUES (1, 1, 'Commander', TO_DATE('2026-01-10', 'YYYY-MM-DD'));
INSERT INTO MISSION_ASSIGNMENT VALUES (2, 1, 'Pilot', TO_DATE('2026-01-10', 'YYYY-MM-DD'));
INSERT INTO MISSION_ASSIGNMENT VALUES (11, 1, 'Mission Specialist', TO_DATE('2026-01-15', 'YYYY-MM-DD'));
INSERT INTO MISSION_ASSIGNMENT VALUES (21, 1, 'Flight Engineer', TO_DATE('2026-01-20', 'YYYY-MM-DD'));
INSERT INTO MISSION_ASSIGNMENT VALUES (3, 2, 'Commander', TO_DATE('2023-05-10', 'YYYY-MM-DD'));
INSERT INTO MISSION_ASSIGNMENT VALUES (12, 2, 'Mission Specialist', TO_DATE('2023-05-10', 'YYYY-MM-DD'));
INSERT INTO MISSION_ASSIGNMENT VALUES (4, 3, 'Pilot', TO_DATE('2014-10-01', 'YYYY-MM-DD'));
INSERT INTO MISSION_ASSIGNMENT VALUES (13, 3, 'Mission Specialist', TO_DATE('2014-10-05', 'YYYY-MM-DD'));
INSERT INTO MISSION_ASSIGNMENT VALUES (9, 4, 'Flight Engineer', TO_DATE('2019-04-20', 'YYYY-MM-DD'));
INSERT INTO MISSION_ASSIGNMENT VALUES (6, 5, 'Commander', TO_DATE('2020-09-15', 'YYYY-MM-DD'));
INSERT INTO MISSION_ASSIGNMENT VALUES (15, 5, 'Mission Specialist', TO_DATE('2020-09-18', 'YYYY-MM-DD'));
INSERT INTO MISSION_ASSIGNMENT VALUES (8, 6, 'Commander', TO_DATE('2020-05-25', 'YYYY-MM-DD'));
INSERT INTO MISSION_ASSIGNMENT VALUES (18, 7, 'Mission Specialist', TO_DATE('2016-01-20', 'YYYY-MM-DD'));
INSERT INTO MISSION_ASSIGNMENT VALUES (2, 7, 'Pilot', TO_DATE('2016-01-25', 'YYYY-MM-DD'));
INSERT INTO MISSION_ASSIGNMENT VALUES (7, 8, 'Commander', TO_DATE('2018-05-15', 'YYYY-MM-DD'));
INSERT INTO MISSION_ASSIGNMENT VALUES (10, 9, 'Pilot', TO_DATE('2022-06-10', 'YYYY-MM-DD'));
INSERT INTO MISSION_ASSIGNMENT VALUES (5, 10, 'Commander', TO_DATE('2023-06-20', 'YYYY-MM-DD'));
INSERT INTO MISSION_ASSIGNMENT VALUES (14, 10, 'Mission Specialist', TO_DATE('2023-06-20', 'YYYY-MM-DD'));

COMMIT;


-- ------------------------------ VIEWS ---------------------------------

-- View 1: Successful Launches Summary
CREATE OR REPLACE VIEW vw_successful_launches AS
SELECT  l.MissionID,
        l.Launch_No,
        l.Launch_Date,
        m.Mission_Name,
        a.Agency_Name,
        r.Rocket_Name,
        s.Site_Name,
        s.Country AS Site_Country,
        sl.Orbit_Achieved
FROM    LAUNCH l
JOIN    SUCCESSFUL_LAUNCH sl ON sl.MissionID = l.MissionID AND sl.Launch_No = l.Launch_No
JOIN    MISSION m            ON m.MissionID  = l.MissionID
JOIN    SPACE_AGENCY a       ON a.AgencyID   = m.AgencyID
JOIN    ROCKET r             ON r.RocketID   = l.RocketID
JOIN    LAUNCH_SITE s        ON s.SiteID     = l.SiteID;

-- View 2: Mission Crew Details
CREATE OR REPLACE VIEW vw_mission_crew AS
SELECT  m.Mission_Name,
        a.First_Name || ' ' || a.Last_Name AS Astronaut_Name,
        ma.Role,
        ma.Assigned_Date
FROM    MISSION_ASSIGNMENT ma
JOIN    ASTRONAUT a ON a.AstronautID = ma.AstronautID
JOIN    MISSION m   ON m.MissionID   = ma.MissionID;

-- Test the views
SELECT * FROM vw_successful_launches ORDER BY Launch_Date;
SELECT * FROM vw_mission_crew ORDER BY Mission_Name, Astronaut_Name;



-- ------------------------------ 3. REPORTS ----------------------------
-- Requirement: report of successful launches showing launch date, mission name,
-- responsible space agency, rocket, launch site, country and achieved orbit.
SELECT  l.MissionID, l.Launch_No, l.Launch_Date, m.Mission_Name, a.Agency_Name,
        r.Rocket_Name, s.Site_Name, s.Country AS Site_Country, sl.Orbit_Achieved
FROM    LAUNCH l
JOIN    SUCCESSFUL_LAUNCH sl ON sl.MissionID = l.MissionID AND sl.Launch_No = l.Launch_No
JOIN    MISSION m            ON m.MissionID  = l.MissionID
JOIN    SPACE_AGENCY a       ON a.AgencyID   = m.AgencyID
JOIN    ROCKET r             ON r.RocketID   = l.RocketID
JOIN    LAUNCH_SITE s        ON s.SiteID     = l.SiteID
ORDER BY l.Launch_Date;

-- Failed launches: the control center is reached through the launch site (1:1)
SELECT  l.MissionID, l.Launch_No, l.Launch_Date, r.Rocket_Name, c.Center_Name, f.Failure_Cause
FROM    FAILED_LAUNCH f
JOIN    LAUNCH l         ON l.MissionID = f.MissionID AND l.Launch_No = f.Launch_No
JOIN    ROCKET r         ON r.RocketID  = l.RocketID
JOIN    LAUNCH_SITE s    ON s.SiteID    = l.SiteID
JOIN    CONTROL_CENTER c ON c.CenterID  = s.CenterID
ORDER BY l.Launch_Date;

-- Mission crew (M:N with Role and Assigned_Date)
SELECT  m.Mission_Name, a.First_Name || ' ' || a.Last_Name AS Astronaut, ma.Role, ma.Assigned_Date
FROM    MISSION_ASSIGNMENT ma
JOIN    ASTRONAUT a ON a.AstronautID = ma.AstronautID
JOIN    MISSION m   ON m.MissionID   = ma.MissionID
ORDER BY m.MissionID, a.AstronautID;

-- Astronauts with their employing agency (1:M)
SELECT  a.AstronautID, a.First_Name || ' ' || a.Last_Name AS Astronaut, sa.Agency_Name
FROM    ASTRONAUT a
JOIN    SPACE_AGENCY sa ON sa.AgencyID = a.AgencyID
ORDER BY a.AstronautID;

-- Multivalued attribute: all nationalities of each astronaut
SELECT  a.AstronautID, a.First_Name || ' ' || a.Last_Name AS Astronaut, n.Nationality
FROM    ASTRONAUT a
JOIN    ASTRONAUT_NATIONALITY n ON n.AstronautID = a.AstronautID
ORDER BY a.AstronautID, n.Nationality;

-- Launch site and its control center with all contact numbers (1:1 + multivalued)
SELECT  s.Site_Name, c.Center_Name, cc.Contact_No
FROM    LAUNCH_SITE s
JOIN    CONTROL_CENTER c          ON c.CenterID  = s.CenterID
JOIN    CONTROL_CENTER_CONTACT cc ON cc.CenterID = c.CenterID
ORDER BY s.SiteID, cc.Contact_No;

-- Satellite, mission and commissioning customer (company or university)
SELECT  st.Satellite_Name, m.Mission_Name, sc.Contact_Email,
        CASE WHEN sc.CompanyID IS NOT NULL THEN 'Private Company' ELSE 'University' END AS Customer_Type,
        COALESCE(pc.Company_Name, u.University_Name) AS Customer_Name
FROM    SATELLITE st
JOIN    MISSION m             ON m.MissionID   = st.MissionID
JOIN    SATELLITE_CUSTOMER sc ON sc.CustomerID = st.CustomerID
LEFT JOIN PRIVATE_COMPANY pc  ON pc.CompanyID   = sc.CompanyID
LEFT JOIN UNIVERSITY u        ON u.UniversityID = sc.UniversityID
ORDER BY st.SatelliteID;

-- Pilot-specialists exist in both parent tables (multiple inheritance)
SELECT  ps.AstronautID, pa.Flight_Hours, ms.Science_Field, ps.Dual_Cert_Date
FROM    PILOT_SPECIALIST ps
JOIN    PILOT_ASTRONAUT pa    ON pa.AstronautID = ps.AstronautID
JOIN    MISSION_SPECIALIST ms ON ms.AstronautID = ps.AstronautID
ORDER BY ps.AstronautID;

-- Aggregation: total launches from each launch site
SELECT  s.Site_Name, COUNT(l.Launch_No) AS Total_Launches
FROM    LAUNCH_SITE s
LEFT JOIN LAUNCH l ON l.SiteID = s.SiteID
GROUP BY s.Site_Name
ORDER BY Total_Launches DESC, s.Site_Name;

-- Row count of every table

SELECT 'SPACE_AGENCY' AS TABLE_NAME, COUNT(*) AS TOTAL_ROWS FROM SPACE_AGENCY
UNION ALL
SELECT 'MISSION', COUNT(*) FROM MISSION
UNION ALL
SELECT 'SATELLITE_CUSTOMER', COUNT(*) FROM SATELLITE_CUSTOMER
UNION ALL
SELECT 'PRIVATE_COMPANY', COUNT(*) FROM PRIVATE_COMPANY
UNION ALL
SELECT 'UNIVERSITY', COUNT(*) FROM UNIVERSITY
UNION ALL
SELECT 'SATELLITE', COUNT(*) FROM SATELLITE
UNION ALL
SELECT 'ASTRONAUT', COUNT(*) FROM ASTRONAUT
UNION ALL
SELECT 'ASTRONAUT_NATIONALITY', COUNT(*) FROM ASTRONAUT_NATIONALITY
UNION ALL
SELECT 'ROCKET', COUNT(*) FROM ROCKET
UNION ALL
SELECT 'CONTROL_CENTER', COUNT(*) FROM CONTROL_CENTER
UNION ALL
SELECT 'CONTROL_CENTER_CONTACT', COUNT(*) FROM CONTROL_CENTER_CONTACT
UNION ALL
SELECT 'LAUNCH_SITE', COUNT(*) FROM LAUNCH_SITE
UNION ALL
SELECT 'LAUNCH', COUNT(*) FROM LAUNCH
UNION ALL
SELECT 'SUCCESSFUL_LAUNCH', COUNT(*) FROM SUCCESSFUL_LAUNCH
UNION ALL
SELECT 'FAILED_LAUNCH', COUNT(*) FROM FAILED_LAUNCH
UNION ALL
SELECT 'DELAYED_LAUNCH', COUNT(*) FROM DELAYED_LAUNCH
UNION ALL
SELECT 'PILOT_ASTRONAUT', COUNT(*) FROM PILOT_ASTRONAUT
UNION ALL
SELECT 'MISSION_SPECIALIST', COUNT(*) FROM MISSION_SPECIALIST
UNION ALL
SELECT 'PILOT_SPECIALIST', COUNT(*) FROM PILOT_SPECIALIST
UNION ALL
SELECT 'MISSION_ASSIGNMENT', COUNT(*) FROM MISSION_ASSIGNMENT;

-- ------------------- 4. DISJOINT / TOTAL CHECKS (should return 0 rows) -------------------
-- A launch must be in exactly one subtype table, and match its Result value.
SELECT l.MissionID, l.Launch_No, l.Result
FROM   LAUNCH l
LEFT JOIN SUCCESSFUL_LAUNCH s ON s.MissionID = l.MissionID AND s.Launch_No = l.Launch_No
LEFT JOIN FAILED_LAUNCH f     ON f.MissionID = l.MissionID AND f.Launch_No = l.Launch_No
LEFT JOIN DELAYED_LAUNCH d    ON d.MissionID = l.MissionID AND d.Launch_No = l.Launch_No
WHERE (CASE WHEN s.Launch_No IS NOT NULL THEN 1 ELSE 0 END
     + CASE WHEN f.Launch_No IS NOT NULL THEN 1 ELSE 0 END
     + CASE WHEN d.Launch_No IS NOT NULL THEN 1 ELSE 0 END) <> 1;

-- ------------------------ 5. STRUCTURE VERIFICATION -----------------------------
SELECT table_name, column_id, column_name, data_type, data_length, nullable
FROM   user_tab_columns
WHERE  table_name IN (
    'ASTRONAUT',
    'ASTRONAUT_NATIONALITY',
    'CONTROL_CENTER',
    'CONTROL_CENTER_CONTACT',
    'DELAYED_LAUNCH',
    'FAILED_LAUNCH',
    'LAUNCH',
    'LAUNCH_SITE',
    'MISSION',
    'MISSION_ASSIGNMENT',
    'MISSION_SPECIALIST',
    'PILOT_ASTRONAUT',
    'PILOT_SPECIALIST',
    'PRIVATE_COMPANY',
    'ROCKET',
    'SATELLITE',
    'SATELLITE_CUSTOMER',
    'SPACE_AGENCY',
    'SUCCESSFUL_LAUNCH',
    'UNIVERSITY'
)
ORDER BY table_name, column_id;

-- Foreign keys (child column -> parent table/column)
SELECT  c.table_name, cc.column_name, r.table_name AS referenced_table, rc.column_name AS referenced_column
FROM    user_constraints c
JOIN    user_cons_columns cc ON c.constraint_name = cc.constraint_name AND c.table_name = cc.table_name
JOIN    user_constraints r   ON c.r_constraint_name = r.constraint_name
JOIN    user_cons_columns rc ON r.constraint_name = rc.constraint_name AND r.table_name = rc.table_name
                            AND cc.position = rc.position
WHERE   c.constraint_type = 'R'
ORDER BY c.table_name, cc.column_name;

-- Primary keys, foreign keys and unique constraints with status
SELECT  c.table_name, cc.column_name, c.constraint_type, c.status
FROM    user_constraints c
JOIN    user_cons_columns cc ON c.constraint_name = cc.constraint_name AND c.table_name = cc.table_name
WHERE   c.constraint_type IN ('P', 'R', 'U')
ORDER BY c.table_name, c.constraint_type;






