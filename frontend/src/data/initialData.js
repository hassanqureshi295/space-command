export const initialState = {
  // ==========================================
  // SPACE_AGENCY
  // ==========================================
  agencies: [
    { AgencyID: 1, Agency_Name: "NASA", Country: "USA", Founded_Year: 1958 },
    { AgencyID: 2, Agency_Name: "European Space Agency", Country: "France", Founded_Year: 1975 },
    { AgencyID: 3, Agency_Name: "ISRO", Country: "India", Founded_Year: 1969 },
    { AgencyID: 4, Agency_Name: "JAXA", Country: "Japan", Founded_Year: 2003 },
    { AgencyID: 5, Agency_Name: "Roscosmos", Country: "Russia", Founded_Year: 1992 },
    { AgencyID: 6, Agency_Name: "CNSA", Country: "China", Founded_Year: 1993 },
    { AgencyID: 7, Agency_Name: "SUPARCO", Country: "Pakistan", Founded_Year: 1961 },
    { AgencyID: 8, Agency_Name: "UAE Space Agency", Country: "UAE", Founded_Year: 2014 },
    { AgencyID: 9, Agency_Name: "Canadian Space Agency", Country: "Canada", Founded_Year: 1989 },
    { AgencyID: 10, Agency_Name: "KARI", Country: "South Korea", Founded_Year: 1989 },
  ],

  // ==========================================
  // MISSION
  // ==========================================
  missions: [
    { MissionID: 1, Mission_Name: "Artemis II", Objective: "Crewed lunar exploration", Mission_Type: "Crewed", Start_Date: "2026-04-15", Status: "Completed", AgencyID: 1 },
    { MissionID: 2, Mission_Name: "Chandrayaan-3", Objective: "Lunar exploration and research", Mission_Type: "Robotic", Start_Date: "2026-03-20", Status: "Completed", AgencyID: 3 },
    { MissionID: 3, Mission_Name: "Mars Exploration", Objective: "Explore the Martian surface", Mission_Type: "Robotic", Start_Date: "2026-02-12", Status: "Active", AgencyID: 1 },
    { MissionID: 4, Mission_Name: "Hope Mars Extension", Objective: "Study the Martian atmosphere", Mission_Type: "Robotic", Start_Date: "2026-07-19", Status: "Active", AgencyID: 8 },
    { MissionID: 5, Mission_Name: "SLIM Follow-on", Objective: "Precision lunar landing research", Mission_Type: "Robotic", Start_Date: "2026-01-20", Status: "Completed", AgencyID: 4 },
    { MissionID: 6, Mission_Name: "Shenzhou-19", Objective: "Crewed orbital research", Mission_Type: "Crewed", Start_Date: "2026-10-30", Status: "Completed", AgencyID: 6 },
    { MissionID: 7, Mission_Name: "Euclid Survey", Objective: "Study dark matter and dark energy", Mission_Type: "Exploration", Start_Date: "2026-06-01", Status: "Active", AgencyID: 2 },
    { MissionID: 8, Mission_Name: "Gaganyaan Uncrewed", Objective: "Demonstrate crew module technology", Mission_Type: "Crewed", Start_Date: "2026-11-08", Status: "Completed", AgencyID: 3 },
    { MissionID: 9, Mission_Name: "Luna-27", Objective: "Robotic lunar exploration", Mission_Type: "Robotic", Start_Date: "2027-03-12", Status: "Active", AgencyID: 5 },
    { MissionID: 10, Mission_Name: "Korea Pathfinder Lunar", Objective: "Lunar mapping and research", Mission_Type: "Robotic", Start_Date: "2027-08-01", Status: "Active", AgencyID: 10 },
    { MissionID: 11, Mission_Name: "Artemis III", Objective: "Crewed lunar landing", Mission_Type: "Crewed", Start_Date: "2027-09-18", Status: "Active", AgencyID: 1 },
    { MissionID: 12, Mission_Name: "MMX", Objective: "Explore the Martian moons", Mission_Type: "Robotic", Start_Date: "2026-09-10", Status: "Failed", AgencyID: 4 },
    { MissionID: 13, Mission_Name: "CMS-03", Objective: "Satellite communications", Mission_Type: "Communications", Start_Date: "2026-05-22", Status: "Completed", AgencyID: 3 },
  ],

  // ==========================================
  // ROCKET
  // ==========================================
  rockets: [
    { RocketID: 1, Rocket_Name: "Falcon 9", Manufacturer: "SpaceX", Payload_Capacity: 22800, Status: "Active" },
    { RocketID: 2, Rocket_Name: "SLS Block 1", Manufacturer: "Boeing", Payload_Capacity: 95000, Status: "Active" },
    { RocketID: 3, Rocket_Name: "LVM3", Manufacturer: "ISRO", Payload_Capacity: 10000, Status: "Active" },
    { RocketID: 4, Rocket_Name: "H3", Manufacturer: "Mitsubishi Heavy Industries", Payload_Capacity: 7900, Status: "Active" },
    { RocketID: 5, Rocket_Name: "Soyuz-2", Manufacturer: "Progress Rocket Space Centre", Payload_Capacity: 8200, Status: "Active" },
    { RocketID: 6, Rocket_Name: "Long March 5", Manufacturer: "CALT", Payload_Capacity: 25000, Status: "Active" },
    { RocketID: 7, Rocket_Name: "Ariane 62", Manufacturer: "ArianeGroup", Payload_Capacity: 10350, Status: "Active" },
    { RocketID: 8, Rocket_Name: "Delta IV Heavy", Manufacturer: "ULA", Payload_Capacity: 28790, Status: "Retired" },
    { RocketID: 9, Rocket_Name: "Nuri", Manufacturer: "Korea Aerospace Research Institute", Payload_Capacity: 3300, Status: "Active" },
    { RocketID: 10, Rocket_Name: "KSLV-III", Manufacturer: "Korea Aerospace Research Institute", Payload_Capacity: 10000, Status: "Active" },
  ],

  // ==========================================
  // CONTROL_CENTER
  // ==========================================
  centers: [
    { CenterID: 1, Center_Name: "Johnson Space Center", Staff_Count: 1500 },
    { CenterID: 2, Center_Name: "Kennedy Launch Control", Staff_Count: 900 },
    { CenterID: 3, Center_Name: "ESOC Darmstadt", Staff_Count: 700 },
    { CenterID: 4, Center_Name: "ISTRAC Bengaluru", Staff_Count: 650 },
    { CenterID: 5, Center_Name: "Tsukuba Space Center", Staff_Count: 800 },
    { CenterID: 6, Center_Name: "Beijing Aerospace Control Center", Staff_Count: 1300 },
    { CenterID: 7, Center_Name: "Mohammed bin Rashid Space Centre", Staff_Count: 450 },
  ],

  // ==========================================
  // CONTROL_CENTER_CONTACT
  // ==========================================
  centerContacts: [
    { CenterID: 1, Contact_No: "+1-281-483-3111" },
    { CenterID: 1, Contact_No: "+1-281-483-4000" },
    { CenterID: 2, Contact_No: "+1-321-867-5000" },
    { CenterID: 3, Contact_No: "+49-6151-900" },
    { CenterID: 4, Contact_No: "+91-80-2217-2200" },
    { CenterID: 5, Contact_No: "+81-29-868-5000" },
    { CenterID: 6, Contact_No: "+86-10-6837-0000" },
    { CenterID: 7, Contact_No: "+971-4-288-3333" },
  ],

  // ==========================================
  // LAUNCH_SITE
  // ==========================================
  sites: [
    { SiteID: 1, Site_Name: "Kennedy Space Center", Location: "Merritt Island, Florida", Country: "USA", CenterID: 1 },
    { SiteID: 2, Site_Name: "Satish Dhawan Space Centre", Location: "Sriharikota, Andhra Pradesh", Country: "India", CenterID: 4 },
    { SiteID: 3, Site_Name: "Guiana Space Centre", Location: "Kourou", Country: "France", CenterID: 3 },
    { SiteID: 4, Site_Name: "Tanegashima Space Center", Location: "Tanegashima", Country: "Japan", CenterID: 5 },
    { SiteID: 5, Site_Name: "Baikonur Cosmodrome", Location: "Baikonur", Country: "Kazakhstan", CenterID: 6 },
    { SiteID: 6, Site_Name: "Wenchang Spacecraft Launch Site", Location: "Wenchang, Hainan", Country: "China", CenterID: 2 },
    { SiteID: 7, Site_Name: "Naro Space Center", Location: "Goheung", Country: "South Korea", CenterID: 7 },
  ],

  // ==========================================
  // LAUNCH
  // Composite Primary Key: MissionID + Launch_No
  // ==========================================
  launches: [
    { MissionID: 1, Launch_No: 1, Launch_Date: "2026-04-15", Launch_Time: "08:30", Result: "Success", RocketID: 2, SiteID: 1 },
    { MissionID: 2, Launch_No: 1, Launch_Date: "2026-03-20", Launch_Time: "09:15", Result: "Success", RocketID: 3, SiteID: 2 },
    { MissionID: 3, Launch_No: 1, Launch_Date: "2026-02-12", Launch_Time: "14:05", Result: "Success", RocketID: 1, SiteID: 1 },
    { MissionID: 4, Launch_No: 1, Launch_Date: "2026-07-19", Launch_Time: "04:40", Result: "Success", RocketID: 4, SiteID: 4 },
    { MissionID: 5, Launch_No: 1, Launch_Date: "2026-01-20", Launch_Time: "00:20", Result: "Success", RocketID: 4, SiteID: 4 },
    { MissionID: 6, Launch_No: 1, Launch_Date: "2026-10-30", Launch_Time: "11:05", Result: "Success", RocketID: 6, SiteID: 6 },
    { MissionID: 7, Launch_No: 1, Launch_Date: "2026-06-01", Launch_Time: "15:12", Result: "Success", RocketID: 7, SiteID: 3 },
    { MissionID: 8, Launch_No: 1, Launch_Date: "2026-11-08", Launch_Time: "06:45", Result: "Success", RocketID: 3, SiteID: 2 },
    { MissionID: 9, Launch_No: 1, Launch_Date: "2027-03-12", Launch_Time: "07:00", Result: "Delayed", RocketID: 5, SiteID: 5 },
    { MissionID: 10, Launch_No: 1, Launch_Date: "2027-08-01", Launch_Time: "03:30", Result: "Delayed", RocketID: 9, SiteID: 7 },
    { MissionID: 11, Launch_No: 1, Launch_Date: "2027-09-18", Launch_Time: "12:10", Result: "Delayed", RocketID: 2, SiteID: 1 },
    { MissionID: 12, Launch_No: 1, Launch_Date: "2026-09-10", Launch_Time: "02:00", Result: "Failure", RocketID: 4, SiteID: 4 },
    { MissionID: 13, Launch_No: 1, Launch_Date: "2026-05-22", Launch_Time: "10:00", Result: "Success", RocketID: 3, SiteID: 2 },
  ],

  // ==========================================
  // SUCCESSFUL_LAUNCH
  // ==========================================
  successfulLaunches: [
    { MissionID: 1, Launch_No: 1, Result: "Success", Orbit_Achieved: "Lunar Transfer Orbit" },
    { MissionID: 2, Launch_No: 1, Result: "Success", Orbit_Achieved: "Lunar Orbit" },
    { MissionID: 3, Launch_No: 1, Result: "Success", Orbit_Achieved: "Mars Transfer Orbit" },
    { MissionID: 4, Launch_No: 1, Result: "Success", Orbit_Achieved: "Mars Orbit" },
    { MissionID: 5, Launch_No: 1, Result: "Success", Orbit_Achieved: "Lunar Orbit" },
    { MissionID: 6, Launch_No: 1, Result: "Success", Orbit_Achieved: "Low Earth Orbit" },
    { MissionID: 7, Launch_No: 1, Result: "Success", Orbit_Achieved: "Sun-Earth L2" },
    { MissionID: 8, Launch_No: 1, Result: "Success", Orbit_Achieved: "Low Earth Orbit" },
    { MissionID: 13, Launch_No: 1, Result: "Success", Orbit_Achieved: "Geostationary Orbit" },
  ],

  // ==========================================
  // FAILED_LAUNCH
  // ==========================================
  failedLaunches: [
    { MissionID: 12, Launch_No: 1, Result: "Failure", Failure_Cause: "Launch vehicle technical failure" },
  ],

  // ==========================================
  // DELAYED_LAUNCH
  // ==========================================
  delayedLaunches: [
    { MissionID: 9, Launch_No: 1, Result: "Delayed", Delay_Reason: "Vehicle preparation pending", Rescheduled_Date: "2027-03-20" },
    { MissionID: 10, Launch_No: 1, Result: "Delayed", Delay_Reason: "Mission readiness review pending", Rescheduled_Date: "2027-08-10" },
    { MissionID: 11, Launch_No: 1, Result: "Delayed", Delay_Reason: "Crew and vehicle preparation", Rescheduled_Date: "2027-09-25" },
  ],

  // ==========================================
  // ASTRONAUT
  // ==========================================
  astronauts: [
    { AstronautID: 1, First_Name: "Reid", Last_Name: "Wiseman", Date_of_Birth: "1975-11-11", Rank: "Commander", AgencyID: 1 },
    { AstronautID: 2, First_Name: "Victor", Last_Name: "Glover", Date_of_Birth: "1976-04-30", Rank: "Pilot", AgencyID: 1 },
    { AstronautID: 3, First_Name: "Christina", Last_Name: "Koch", Date_of_Birth: "1979-01-29", Rank: "Mission Specialist", AgencyID: 1 },
    { AstronautID: 4, First_Name: "Jeremy", Last_Name: "Hansen", Date_of_Birth: "1975-01-27", Rank: "Mission Specialist", AgencyID: 9 },
    { AstronautID: 5, First_Name: "Soichi", Last_Name: "Noguchi", Date_of_Birth: "1965-04-15", Rank: "Pilot", AgencyID: 4 },
    { AstronautID: 6, First_Name: "Koichi", Last_Name: "Wakata", Date_of_Birth: "1963-08-01", Rank: "Pilot", AgencyID: 4 },
    { AstronautID: 7, First_Name: "Samantha", Last_Name: "Cristoforetti", Date_of_Birth: "1977-04-26", Rank: "Mission Specialist", AgencyID: 2 },
    { AstronautID: 8, First_Name: "Ye", Last_Name: "Guangfu", Date_of_Birth: "1980-09-01", Rank: "Commander", AgencyID: 6 },
    { AstronautID: 9, First_Name: "Cai", Last_Name: "Xuzhe", Date_of_Birth: "1976-05-01", Rank: "Pilot", AgencyID: 6 },
    { AstronautID: 10, First_Name: "Wang", Last_Name: "Yaping", Date_of_Birth: "1980-01-01", Rank: "Mission Specialist", AgencyID: 6 },
    { AstronautID: 11, First_Name: "Sultan", Last_Name: "Al Neyadi", Date_of_Birth: "1981-05-23", Rank: "Mission Specialist", AgencyID: 8 },
    { AstronautID: 12, First_Name: "Jonny", Last_Name: "Kim", Date_of_Birth: "1984-02-05", Rank: "Mission Specialist", AgencyID: 1 },
    { AstronautID: 13, First_Name: "Oleg", Last_Name: "Kononenko", Date_of_Birth: "1964-06-21", Rank: "Pilot", AgencyID: 5 },
    { AstronautID: 14, First_Name: "Shubhanshu", Last_Name: "Shukla", Date_of_Birth: "1985-10-10", Rank: "Mission Specialist", AgencyID: 3 },
    { AstronautID: 15, First_Name: "Prasanth", Last_Name: "Nair", Date_of_Birth: "1976-08-26", Rank: "Mission Specialist", AgencyID: 3 },
  ],

  // ==========================================
  // ASTRONAUT_NATIONALITY
  // Composite Primary Key: AstronautID + Nationality
  // ==========================================
  astronautNationalities: [
    { AstronautID: 1, Nationality: "American" },
    { AstronautID: 2, Nationality: "American" },
    { AstronautID: 3, Nationality: "American" },
    { AstronautID: 4, Nationality: "Canadian" },
    { AstronautID: 5, Nationality: "Japanese" },
    { AstronautID: 6, Nationality: "Japanese" },
    { AstronautID: 7, Nationality: "Italian" },
    { AstronautID: 8, Nationality: "Chinese" },
    { AstronautID: 9, Nationality: "Chinese" },
    { AstronautID: 10, Nationality: "Chinese" },
    { AstronautID: 11, Nationality: "Emirati" },
    { AstronautID: 12, Nationality: "American" },
    { AstronautID: 13, Nationality: "Russian" },
    { AstronautID: 14, Nationality: "Indian" },
    { AstronautID: 15, Nationality: "Indian" },
  ],

  // ==========================================
  // PILOT_ASTRONAUT
  // ==========================================
  pilotAstronauts: [
    { AstronautID: 1, Flight_Hours: 3200 },
    { AstronautID: 2, Flight_Hours: 2850 },
    { AstronautID: 5, Flight_Hours: 3600 },
    { AstronautID: 6, Flight_Hours: 2400 },
    { AstronautID: 8, Flight_Hours: 2750 },
    { AstronautID: 9, Flight_Hours: 3050 },
    { AstronautID: 13, Flight_Hours: 5200 },
  ],

  // ==========================================
  // MISSION_SPECIALIST
  // ==========================================
  missionSpecialists: [
    { AstronautID: 3, Science_Field: "Biology" },
    { AstronautID: 4, Science_Field: "Geology" },
    { AstronautID: 7, Science_Field: "Robotics" },
    { AstronautID: 10, Science_Field: "Physics" },
    { AstronautID: 11, Science_Field: "Atmospheric Science" },
    { AstronautID: 12, Science_Field: "Medicine" },
    { AstronautID: 14, Science_Field: "Chemistry" },
    { AstronautID: 15, Science_Field: "Materials Science" },
  ],

  // ==========================================
  // PILOT_SPECIALIST
  // ==========================================
  pilotSpecialists: [],

  // ==========================================
  // MISSION_ASSIGNMENT
  // Composite Primary Key: AstronautID + MissionID
  // ==========================================
  assignments: [
    { AstronautID: 1, MissionID: 1, Role: "Commander", Assigned_Date: "2025-05-10" },
    { AstronautID: 2, MissionID: 1, Role: "Pilot", Assigned_Date: "2025-05-10" },
    { AstronautID: 3, MissionID: 1, Role: "Mission Specialist", Assigned_Date: "2025-05-10" },
    { AstronautID: 4, MissionID: 1, Role: "Mission Specialist", Assigned_Date: "2025-05-10" },
    { AstronautID: 8, MissionID: 6, Role: "Commander", Assigned_Date: "2025-01-15" },
    { AstronautID: 9, MissionID: 6, Role: "Pilot", Assigned_Date: "2025-01-15" },
    { AstronautID: 10, MissionID: 6, Role: "Mission Specialist", Assigned_Date: "2025-01-15" },
    { AstronautID: 14, MissionID: 8, Role: "Commander", Assigned_Date: "2025-08-01" },
    { AstronautID: 15, MissionID: 8, Role: "Pilot", Assigned_Date: "2025-08-01" },
    { AstronautID: 3, MissionID: 11, Role: "Commander", Assigned_Date: "2026-02-10" },
    { AstronautID: 4, MissionID: 11, Role: "Pilot", Assigned_Date: "2026-02-10" },
    { AstronautID: 13, MissionID: 9, Role: "Commander", Assigned_Date: "2026-01-15" },
  ],

  // ==========================================
  // PRIVATE_COMPANY
  // ==========================================
  privateCompanies: [
    { CompanyID: 1, Company_Name: "SpaceX", Country: "USA" },
    { CompanyID: 2, Company_Name: "Blue Origin", Country: "USA" },
  ],

  // ==========================================
  // UNIVERSITY
  // ==========================================
  universities: [
    { UniversityID: 1, University_Name: "MIT", Country: "USA" },
    { UniversityID: 2, University_Name: "University of Tokyo", Country: "Japan" },
  ],

  // ==========================================
  // SATELLITE_CUSTOMER
  // ==========================================
  satelliteCustomers: [
    { CustomerID: 1, Contact_Email: "research@spacex.com", CompanyID: 1, UniversityID: null },
    { CustomerID: 2, Contact_Email: "satellite@blueorigin.com", CompanyID: 2, UniversityID: null },
    { CustomerID: 3, Contact_Email: "space-research@mit.edu", CompanyID: null, UniversityID: 1 },
    { CustomerID: 4, Contact_Email: "research@u-tokyo.ac.jp", CompanyID: null, UniversityID: 2 },
  ],

  // ==========================================
  // SATELLITE
  // ==========================================
  satellites: [
    { SatelliteID: 1, Satellite_Name: "Chandrayaan-3 Propulsion Module", Satellite_Type: "Research", Weight_kg: 2148, Orbit_Type: "Lunar", MissionID: 2, CustomerID: 3 },
    { SatelliteID: 2, Satellite_Name: "Hope EMIRS", Satellite_Type: "Climate Observation", Weight_kg: 1350, Orbit_Type: "Mars", MissionID: 4, CustomerID: 1 },
    { SatelliteID: 3, Satellite_Name: "Euclid NISP", Satellite_Type: "Scientific Research", Weight_kg: 2165, Orbit_Type: "L2", MissionID: 7, CustomerID: 4 },
    { SatelliteID: 4, Satellite_Name: "SLIM Multi-Band Camera", Satellite_Type: "Imaging", Weight_kg: 7, Orbit_Type: "Lunar", MissionID: 5, CustomerID: null },
    { SatelliteID: 5, Satellite_Name: "Tianlian Relay Support", Satellite_Type: "Communication", Weight_kg: 5000, Orbit_Type: "LEO", MissionID: 6, CustomerID: 2 },
    { SatelliteID: 6, Satellite_Name: "Gaganyaan Crew Module", Satellite_Type: "Crew Transport", Weight_kg: 3735, Orbit_Type: "LEO", MissionID: 8, CustomerID: null },
    { SatelliteID: 7, Satellite_Name: "KPLO Imager", Satellite_Type: "Imaging", Weight_kg: 678, Orbit_Type: "Lunar", MissionID: 10, CustomerID: 4 },
    { SatelliteID: 8, Satellite_Name: "Mars Relay", Satellite_Type: "Communication", Weight_kg: 1200, Orbit_Type: "Mars", MissionID: 3, CustomerID: 1 },
    { SatelliteID: 9, Satellite_Name: "Artemis III Hab Comm", Satellite_Type: "Communication", Weight_kg: 800, Orbit_Type: "Lunar", MissionID: 11, CustomerID: null },
    { SatelliteID: 10, Satellite_Name: "CMS-03", Satellite_Type: "Communication", Weight_kg: 5600, Orbit_Type: "GEO", MissionID: 13, CustomerID: 2 },
  ],

  // ==========================================
  // FRONTEND-ONLY ACTIVITY LOG
  // Not an Oracle table
  // ==========================================
  activities: [
    { ActivityID: 1, Occurred_At: "2026-12-20T06:40:00.000Z", Message: "Artemis III crew assignments confirmed.", Area: "Mission" },
    { ActivityID: 2, Occurred_At: "2026-12-19T15:10:00.000Z", Message: "MMX launch marked as failed.", Area: "Launch" },
    { ActivityID: 3, Occurred_At: "2026-12-19T09:25:00.000Z", Message: "Gaganyaan crew module moved to commissioning.", Area: "Satellite" },
    { ActivityID: 4, Occurred_At: "2026-12-18T18:05:00.000Z", Message: "Luna-27 launch preparation is pending.", Area: "Launch" },
    { ActivityID: 5, Occurred_At: "2026-12-18T11:30:00.000Z", Message: "Johnson Space Center reported operational.", Area: "Center" },
  ],
};