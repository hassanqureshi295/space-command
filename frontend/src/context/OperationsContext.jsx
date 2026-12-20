import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useRef,
  useState,
} from "react";

import { initialState } from "../data/initialData";

import {
  getAgencies,
  createAgency,
  updateAgency,
  deleteAgency,
} from "../services/agencyService";

import {
  getMissions,
  createMission,
  updateMission,
  deleteMission,
} from "../services/missionService";

import {
  getLaunches,
  createLaunch,
  updateLaunch,
  deleteLaunch,
} from "../services/launchService";

const OperationsContext = createContext(null);

/*
|--------------------------------------------------------------------------
| Primary Key Configuration
|--------------------------------------------------------------------------
*/

const PRIMARY_KEYS = {
  agencies: "AgencyID",
  missions: "MissionID",
  rockets: "RocketID",
  astronauts: "AstronautID",
  satellites: "SatelliteID",
  sites: "SiteID",
  centers: "CenterID",

  launches: ["MissionID", "Launch_No"],
  assignments: ["AstronautID", "MissionID"],

  privateCompanies: "CompanyID",
  universities: "UniversityID",
  satelliteCustomers: "CustomerID",

  centerContacts: ["CenterID", "Contact_No"],
  astronautNationalities: ["AstronautID", "Nationality"],

  successfulLaunches: ["MissionID", "Launch_No"],
  failedLaunches: ["MissionID", "Launch_No"],
  delayedLaunches: ["MissionID", "Launch_No"],

  pilotAstronauts: "AstronautID",
  missionSpecialists: "AstronautID",
  pilotSpecialists: "AstronautID",

  activities: "ActivityID",
};

/*
|--------------------------------------------------------------------------
| ID Generation
|--------------------------------------------------------------------------
*/

function nextId(list, key) {
  return (
    list.reduce(
      (max, row) => Math.max(max, Number(row[key]) || 0),
      0
    ) + 1
  );
}

/*
|--------------------------------------------------------------------------
| Record Identity Helpers
|--------------------------------------------------------------------------
*/

function getIdentity(collection, row) {
  const keys = PRIMARY_KEYS[collection];

  if (!keys || !row) return null;

  if (Array.isArray(keys)) {
    return keys.map((key) => row[key]);
  }

  return row[keys];
}

function sameIdentity(collection, first, second) {
  const firstIdentity = getIdentity(collection, first);
  const secondIdentity = getIdentity(collection, second);

  if (firstIdentity === null || secondIdentity === null) {
    return false;
  }

  if (Array.isArray(firstIdentity)) {
    return (
      Array.isArray(secondIdentity) &&
      firstIdentity.every(
        (value, index) => value === secondIdentity[index]
      )
    );
  }

  return firstIdentity === secondIdentity;
}

function matchesId(collection, row, id) {
  const keys = PRIMARY_KEYS[collection];

  if (!keys || !row || id === undefined || id === null) {
    return false;
  }

  if (Array.isArray(keys)) {
    if (typeof id !== "object") return false;

    return keys.every((key) => row[key] === id[key]);
  }

  return row[keys] === id;
}

/*
|--------------------------------------------------------------------------
| Activity Log
|--------------------------------------------------------------------------
*/

function withActivity(state, message, area) {
  const activity = {
    ActivityID: nextId(state.activities, "ActivityID"),
    Occurred_At: new Date().toISOString(),
    Message: message,
    Area: area,
  };

  return [activity, ...state.activities].slice(0, 40);
}

/*
|--------------------------------------------------------------------------
| Record Preparation
|--------------------------------------------------------------------------
*/

function prepareRow(state, collection, row) {
  const keys = PRIMARY_KEYS[collection];

  if (!keys) {
    throw new Error(`Unknown collection: ${collection}`);
  }

  const newRow = { ...row };

  // Composite primary keys must be provided by the form.
  if (Array.isArray(keys)) {
    const missingKeys = keys.filter(
      (key) =>
        newRow[key] === undefined ||
        newRow[key] === null ||
        newRow[key] === ""
    );

    if (missingKeys.length > 0) {
      throw new Error(
        `Missing primary key: ${missingKeys.join(", ")}`
      );
    }

    return newRow;
  }

  // Generate a primary key if it was not supplied.
  if (
    newRow[keys] === undefined ||
    newRow[keys] === null ||
    newRow[keys] === ""
  ) {
    newRow[keys] = nextId(state[collection] || [], keys);
  }

  return newRow;
}

/*
|--------------------------------------------------------------------------
| Reducer
|--------------------------------------------------------------------------
*/

function reducer(state, action) {
  // Replace selected collections with real API data.
  if (action.type === "hydrate") {
    return {
      ...state,
      ...action.data,
    };
  }

  if (action.type === "insert") {
    const row = prepareRow(
      state,
      action.collection,
      action.row
    );

    return {
      ...state,

      [action.collection]: [
        ...state[action.collection],
        row,
      ],

      activities: withActivity(
        state,
        action.message,
        action.area
      ),
    };
  }

  if (action.type === "update") {
    return {
      ...state,

      [action.collection]: state[action.collection].map(
        (row) =>
          sameIdentity(
            action.collection,
            row,
            action.row
          )
            ? { ...row, ...action.row }
            : row
      ),

      activities: withActivity(
        state,
        action.message,
        action.area
      ),
    };
  }

  if (action.type === "remove") {
    return {
      ...state,

      [action.collection]: state[action.collection].filter(
        (row) =>
          !matchesId(
            action.collection,
            row,
            action.id
          )
      ),

      activities: withActivity(
        state,
        action.message,
        action.area
      ),
    };
  }

  return state;
}

/*
|--------------------------------------------------------------------------
| Referential Integrity Checks
|--------------------------------------------------------------------------
*/

function blockReason(state, collection, id) {
  // Agencies are checked by the database (it knows about every linked
  // mission and astronaut and returns a clear message).
  if (collection === "agencies") {
    return [];
  }

  // Missions are checked by the database (it counts the linked
  // launches, satellites and crew assignments and returns a clear message).
  if (collection === "missions") {
    return [];
  }

  if (collection === "astronauts") {
    const hits = [];

    if (state.assignments.some((row) => row.AstronautID === id)) {
      hits.push("mission assignments");
    }

    if (
      state.astronautNationalities.some(
        (row) => row.AstronautID === id
      )
    ) {
      hits.push("nationalities");
    }

    if (
      state.pilotAstronauts.some(
        (row) => row.AstronautID === id
      )
    ) {
      hits.push("pilot records");
    }

    if (
      state.missionSpecialists.some(
        (row) => row.AstronautID === id
      )
    ) {
      hits.push("specialist records");
    }

    if (
      state.pilotSpecialists.some(
        (row) => row.AstronautID === id
      )
    ) {
      hits.push("pilot-specialist records");
    }

    return hits;
  }

  if (collection === "pilotAstronauts") {
    return state.pilotSpecialists.some(
      (row) => row.AstronautID === id
    )
      ? ["pilot-specialist records"]
      : [];
  }

  if (collection === "missionSpecialists") {
    return state.pilotSpecialists.some(
      (row) => row.AstronautID === id
    )
      ? ["pilot-specialist records"]
      : [];
  }

  if (collection === "rockets") {
    return state.launches.some(
      (row) => row.RocketID === id
    )
      ? ["launches"]
      : [];
  }

  if (collection === "sites") {
    return state.launches.some(
      (row) => row.SiteID === id
    )
      ? ["launches"]
      : [];
  }

  if (collection === "centers") {
    const hits = [];

    if (state.sites.some((row) => row.CenterID === id)) {
      hits.push("launch sites");
    }

    if (
      state.centerContacts.some(
        (row) => row.CenterID === id
      )
    ) {
      hits.push("contact numbers");
    }

    return hits;
  }

  // Launches are checked by the database (the launch and its outcome
  // details are removed together in one transaction).
  if (collection === "launches") {
    return [];
  }

  if (collection === "privateCompanies") {
    return state.satelliteCustomers.some(
      (row) => row.CompanyID === id
    )
      ? ["satellite customers"]
      : [];
  }

  if (collection === "universities") {
    return state.satelliteCustomers.some(
      (row) => row.UniversityID === id
    )
      ? ["satellite customers"]
      : [];
  }

  if (collection === "satelliteCustomers") {
    return state.satellites.some(
      (row) => row.CustomerID === id
    )
      ? ["satellites"]
      : [];
  }

  return [];
}

/*
|--------------------------------------------------------------------------
| Operations Provider
|--------------------------------------------------------------------------
*/

export function OperationsProvider({ children }) {
  // Agencies, missions and launches come from the database, so they
  // start empty instead of showing dummy rows if the API is unreachable.
  const [state, dispatch] = useReducer(
    reducer,
    initialState,
    (initial) => ({
      ...initial,
      agencies: [],
      missions: [],
      launches: [],
    })
  );

  const [toasts, setToasts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState(null);
  const [loadErrors, setLoadErrors] = useState({});
  const requestId = useRef(0);

  /*
  |--------------------------------------------------------------------------
  | Notifications
  |--------------------------------------------------------------------------
  */

  const notify = useCallback((type, message) => {
    const id = `${Date.now()}-${Math.random()}`;

    setToasts((current) => [
      ...current,
      { id, type, message },
    ]);

    setTimeout(() => {
      setToasts((current) =>
        current.filter((toast) => toast.id !== id)
      );
    }, 3400);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((current) =>
      current.filter((toast) => toast.id !== id)
    );
  }, []);

  /*
  |--------------------------------------------------------------------------
  | Load Initial Database Data
  |--------------------------------------------------------------------------
  */

  const loadData = useCallback(async () => {
    const id = ++requestId.current;

    setLoading(true);

    const results = await Promise.allSettled([
      getAgencies(),
      getMissions(),
      getLaunches(),
    ]);

    // A newer request (or an unmount) made this one outdated.
    if (id !== requestId.current) return;

    const data = {};
    const errors = {};

    if (results[0].status === "fulfilled") {
      data.agencies = results[0].value;
    } else {
      errors.agencies =
        results[0].reason?.message || "Unable to load agencies.";
    }

    if (results[1].status === "fulfilled") {
      data.missions = results[1].value;
    } else {
      errors.missions =
        results[1].reason?.message || "Unable to load missions.";
    }

    if (results[2].status === "fulfilled") {
      data.launches = results[2].value;
    } else {
      errors.launches =
        results[2].reason?.message || "Unable to load launches.";
    }

    dispatch({ type: "hydrate", data });

    const messages = Object.values(errors);

    setLoadErrors(errors);
    setApiError(messages.length ? messages.join(" | ") : null);

    if (messages.length) {
      notify("error", "Some database records could not be loaded.");
    }

    setLoading(false);
  }, [notify]);

  useEffect(() => {
    loadData();

    return () => {
      requestId.current += 1;
    };
  }, [loadData]);

  /*
  |--------------------------------------------------------------------------
  | Save Record
  |--------------------------------------------------------------------------
  */

  const saveRecord = useCallback(
    async (collection, row, message, area, isEdit) => {
      try {
        if (!state[collection]) {
          throw new Error(
            `Collection "${collection}" does not exist.`
          );
        }

        if (!PRIMARY_KEYS[collection]) {
          throw new Error(
            `Primary key configuration missing for "${collection}".`
          );
        }

        // Missions and launches get their numbers from the database
        // (a launch number may be left blank), so the client never
        // guesses one (a guess can clash with rows it has not loaded).
        const preparedRow =
          isEdit || collection === "missions" || collection === "launches"
            ? row
            : prepareRow(state, collection, row);

        let savedRow = preparedRow;

        // Agencies: Oracle API.
        if (collection === "agencies") {
          savedRow = isEdit
            ? await updateAgency(
              preparedRow.AgencyID,
              preparedRow
            )
            : await createAgency(preparedRow);
        }

        // Missions: Oracle API.
        else if (collection === "missions") {
          savedRow = isEdit
            ? await updateMission(
              preparedRow.MissionID,
              preparedRow
            )
            : await createMission(preparedRow);
        }

        // Launches: Oracle API (launch + outcome details together).
        else if (collection === "launches") {
          savedRow = isEdit
            ? await updateLaunch(
              preparedRow.MissionID,
              preparedRow.Launch_No,
              preparedRow
            )
            : await createLaunch(preparedRow);
        }

        // Update local state only after API success.
        dispatch({
          type: isEdit ? "update" : "insert",
          collection,
          row: savedRow,
          message,
          area,
        });

        notify("success", message);

        // The saved row (always truthy) so callers can select it.
        return savedRow;
      } catch (error) {
        notify(
          "error",
          error.message || "Unable to save record."
        );

        return false;
      }
    },
    [notify, state]
  );

  /*
  |--------------------------------------------------------------------------
  | Remove Record
  |--------------------------------------------------------------------------
  */

  const removeRecord = useCallback(
    async (collection, id, label, area) => {
      try {
        if (!state[collection]) {
          throw new Error(
            `Collection "${collection}" does not exist.`
          );
        }

        const hits = blockReason(
          state,
          collection,
          id
        );

        if (hits.length > 0) {
          throw new Error(
            `${label} is still linked to ${hits.join(", ")}.`
          );
        }

        // Agencies: Oracle API.
        if (collection === "agencies") {
          await deleteAgency(id);
        }

        // Missions: Oracle API.
        else if (collection === "missions") {
          await deleteMission(id);
        }

        // Launches: Oracle API (id = { MissionID, Launch_No }).
        else if (collection === "launches") {
          await deleteLaunch(id.MissionID, id.Launch_No);
        }

        const message = `${label} deleted.`;

        dispatch({
          type: "remove",
          collection,
          id,
          message,
          area,
        });

        notify("success", message);

        return true;
      } catch (error) {
        notify(
          "error",
          error.message || "Unable to delete record."
        );

        return false;
      }
    },
    [notify, state]
  );

  /*
  |--------------------------------------------------------------------------
  | Context Value
  |--------------------------------------------------------------------------
  */

  const value = {
    ...state,

    loading,
    apiError,
    loadErrors,
    reload: loadData,

    toasts,
    dismissToast,

    saveRecord,
    removeRecord,
    notify,
  };

  return (
    <OperationsContext.Provider value={value}>
      {children}

      <div className="fixed bottom-4 right-4 z-[70] flex w-[min(100%-2rem,22rem)] flex-col gap-2">
        {toasts.map((toast) => (
          <button
            key={toast.id}
            type="button"
            onClick={() => dismissToast(toast.id)}
            className={`rounded-lg border px-4 py-3 text-left text-sm shadow-sm ${toast.type === "error"
              ? "border-rose-200 bg-rose-50 text-rose-800"
              : "border-emerald-200 bg-white text-slate-800"
              }`}
          >
            {toast.message}
          </button>
        ))}
      </div>
    </OperationsContext.Provider>
  );
}

/*
|--------------------------------------------------------------------------
| Custom Hook
|--------------------------------------------------------------------------
*/

export function useOperations() {
  const context = useContext(OperationsContext);

  if (!context) {
    throw new Error(
      "useOperations must be used within OperationsProvider"
    );
  }

  return context;
}