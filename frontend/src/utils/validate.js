function required(value, label) {
  if (
    value === undefined ||
    value === null ||
    String(value).trim() === ""
  ) {
    return `${label} is required.`;
  }

  return "";
}

function positive(value, label) {
  const number = Number(value);

  if (!Number.isFinite(number) || number <= 0) {
    return `${label} must be greater than zero.`;
  }

  return "";
}

function nonNegative(value, label) {
  const number = Number(value);

  if (!Number.isFinite(number) || number < 0) {
    return `${label} must be zero or greater.`;
  }

  return "";
}

function validDate(value, label) {
  if (required(value, label)) {
    return `${label} is required.`;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return `Enter a valid ${label.toLowerCase()}.`;
  }

  return "";
}

function maxLength(value, max, label) {
  if (String(value ?? "").trim().length > max) {
    return `${label} must be ${max} characters or fewer.`;
  }

  return "";
}

function oneOf(value, allowed, label) {
  if (!allowed.includes(value)) {
    return `${label} must be one of: ${allowed.join(", ")}.`;
  }

  return "";
}

function yearInRange(value) {
  const year = Number(value);

  if (
    !Number.isInteger(year) ||
    year < 1900 ||
    year > 2100
  ) {
    return "Founded year must be between 1900 and 2100.";
  }

  return "";
}

function compact(errors) {
  return Object.fromEntries(
    Object.entries(errors).filter(([, message]) => message)
  );
}

/*
|--------------------------------------------------------------------------
| SPACE AGENCY
|--------------------------------------------------------------------------
*/

export function validateAgency(form) {
  return compact({
    Agency_Name: required(form.Agency_Name, "Agency name"),
    Country: required(form.Country, "Country"),
    Founded_Year: yearInRange(form.Founded_Year),
  });
}

/*
|--------------------------------------------------------------------------
| MISSION
|--------------------------------------------------------------------------
*/

export function validateMission(form) {
  return compact({
    Mission_Name:
      required(form.Mission_Name, "Mission name") ||
      maxLength(form.Mission_Name, 100, "Mission name"),
    Mission_Type:
      required(form.Mission_Type, "Mission type") ||
      maxLength(form.Mission_Type, 50, "Mission type"),
    Objective: maxLength(form.Objective, 200, "Objective"),
    Start_Date: validDate(form.Start_Date, "Start date"),
    Status: oneOf(
      form.Status,
      ["Active", "Completed", "Failed"],
      "Status"
    ),
    AgencyID: required(form.AgencyID, "Agency"),
  });
}

/*
|--------------------------------------------------------------------------
| LAUNCH
|--------------------------------------------------------------------------
*/

export function validateLaunch(form) {
  const time = String(form.Launch_Time || "");

  return compact({
    MissionID: required(form.MissionID, "Mission"),
    RocketID: required(form.RocketID, "Rocket"),
    SiteID: required(form.SiteID, "Launch site"),
    Launch_Date: validDate(form.Launch_Date, "Launch date"),
    Launch_Time: !/^\d{2}:\d{2}$/.test(time)
      ? "Enter a launch time as HH:MM."
      : "",
    Result: oneOf(
      form.Result,
      ["Success", "Failure", "Delayed"],
      "Result"
    ),
  });
}

/*
|--------------------------------------------------------------------------
| ASTRONAUT
|--------------------------------------------------------------------------
*/

export function validateAstronaut(form) {
  return compact({
    First_Name: required(form.First_Name, "First name"),
    Last_Name: required(form.Last_Name, "Last name"),
    Date_of_Birth: validDate(
      form.Date_of_Birth,
      "Date of birth"
    ),
    AgencyID: required(form.AgencyID, "Agency"),
  });
}

/*
|--------------------------------------------------------------------------
| ROCKET
|--------------------------------------------------------------------------
*/

export function validateRocket(form) {
  return compact({
    Rocket_Name: required(form.Rocket_Name, "Rocket name"),
    Manufacturer: required(form.Manufacturer, "Manufacturer"),
    Payload_Capacity: positive(
      form.Payload_Capacity,
      "Payload capacity"
    ),
    Status: oneOf(
      form.Status,
      ["Active", "Retired"],
      "Status"
    ),
  });
}

/*
|--------------------------------------------------------------------------
| SATELLITE
|--------------------------------------------------------------------------
*/

export function validateSatellite(form) {
  return compact({
    Satellite_Name: required(
      form.Satellite_Name,
      "Satellite name"
    ),
    Satellite_Type: required(
      form.Satellite_Type,
      "Satellite type"
    ),
    Weight_kg: positive(form.Weight_kg, "Weight"),
    Orbit_Type: required(form.Orbit_Type, "Orbit type"),
    MissionID: required(form.MissionID, "Mission"),
  });
}

/*
|--------------------------------------------------------------------------
| LAUNCH SITE
|--------------------------------------------------------------------------
*/

export function validateSite(form) {
  return compact({
    Site_Name: required(form.Site_Name, "Site name"),
    Location: required(form.Location, "Location"),
    Country: required(form.Country, "Country"),
    CenterID: required(form.CenterID, "Control center"),
  });
}

/*
|--------------------------------------------------------------------------
| CONTROL CENTER
|--------------------------------------------------------------------------
*/

export function validateCenter(form) {
  return compact({
    Center_Name: required(form.Center_Name, "Center name"),
    Staff_Count: nonNegative(
      form.Staff_Count,
      "Staff count"
    ),
  });
}