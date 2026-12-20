import { BrowserRouter, Routes, Route } from "react-router-dom";

import MainLayout from "./components/layout/MainLayout";
import PagePlaceholder from "./components/common/PagePlaceholder";
import Agencies from "./pages/Agencies";

import Dashboard from "./pages/Dashboard";
import Missions from "./pages/Missions";
import Launches from "./pages/Launches";
import Astronauts from "./pages/Astronauts";
import MissionDetails from "./pages/MissionDetails";
import Rockets from "./pages/Rockets";
import Satellites from "./pages/Satellites";
import LaunchSites from "./pages/LaunchSites";
import ControlCenters from "./pages/ControlCenters";
import MongoExplorer from "./pages/MongoExplorer";
import Reports from "./pages/Reports";

function App() {
  return (
    <BrowserRouter>

      <MainLayout>

        <Routes>

          <Route path="/" element={<Dashboard />} />

          <Route path="/agencies" element={<Agencies />} />

          <Route path="/missions" element={<Missions />} />

          <Route path="/missions/:id" element={<MissionDetails />} />
          {/* 
          <Route path="/launches" element={
            <PagePlaceholder
              title="Launch Operations"
              description="Monitor and manage launch operations."
            />
          } /> */}

          {/* <Route path="/astronauts" element={
            <PagePlaceholder
              title="Astronauts"
              description="Manage astronaut profiles and assignments."
            />
          } /> */}

          <Route path="/launches" element={<Launches />} />
          <Route path="/astronauts" element={<Astronauts />} />

          {/* <Route path="/rockets" element={
            <PagePlaceholder
              title="Rockets"
              description="Manage rockets and their specifications."
            />
          } /> */}
          <Route path="/rockets" element={<Rockets />} />

          <Route path="/satellites" element={<Satellites />} />

          {/* <Route path="/launch-sites" element={
            <PagePlaceholder
              title="Launch Sites"
              description="Manage launch facilities and locations."
            />
          } /> */}

          <Route path="/launch-sites" element={<LaunchSites />} />

          {/* <Route path="/control-centers" element={
            <PagePlaceholder
              title="Control Centers"
              description="Manage space mission control centers."
            />
          } /> */}

          <Route path="/control-centers" element={<ControlCenters />} />
          {/* 
          <Route path="/mongodb" element={
            <PagePlaceholder
              title="MongoDB Explorer"
              description="Explore collections and perform NoSQL operations."
            />
          } /> */}

          <Route path="/mongo-explorer" element={<MongoExplorer />} />

          {/* <Route path="/reports" element={
            <PagePlaceholder
              title="Reports & Analytics"
              description="Explore database reports and analytics."
            />
          } /> */}

          <Route path="/reports" element={<Reports />} />

          <Route path="*" element={
            <PagePlaceholder
              title="Page Not Found"
              description="The requested page does not exist."
            />
          } />

        </Routes>

      </MainLayout>

    </BrowserRouter>
  );
}

export default App;