import { useState } from "react";
import {
    Database,
    FileJson,
    Search,
    ChevronRight,
    Copy,
    Braces,
    Layers3,
} from "lucide-react";

import PageHeader from "../components/common/PageHeader";

const collections = {
    mission_logs: [
        {
            _id: "LOG-001",
            mission_id: 1,
            event: "Mission preparation started",
            category: "Preparation",
            timestamp: "2026-10-12T09:30:00Z",
            details: {
                team: "Mission Control",
                status: "Completed",
                location: "Kennedy Space Center",
            },
        },
        {
            _id: "LOG-002",
            mission_id: 1,
            event: "Pre-launch inspection completed",
            category: "Inspection",
            timestamp: "2026-10-13T14:20:00Z",
            details: {
                team: "Engineering",
                status: "Completed",
                report_id: "RPT-102",
            },
        },
        {
            _id: "LOG-003",
            mission_id: 2,
            event: "Communication test initiated",
            category: "Communication",
            timestamp: "2026-10-15T11:00:00Z",
            details: {
                team: "Communication Unit",
                status: "In Progress",
                signal: "Stable",
            },
        },
    ],

    telemetry_data: [
        {
            _id: "TEL-001",
            mission_id: 1,
            temperature: 28.5,
            pressure: 101.3,
            velocity: 7.8,
            recorded_at: "2026-10-12T10:00:00Z",
            sensors: {
                temperature_sensor: "Active",
                pressure_sensor: "Active",
                velocity_sensor: "Active",
            },
        },
        {
            _id: "TEL-002",
            mission_id: 1,
            temperature: 30.2,
            pressure: 99.8,
            velocity: 8.1,
            recorded_at: "2026-10-12T10:05:00Z",
            sensors: {
                temperature_sensor: "Active",
                pressure_sensor: "Active",
                velocity_sensor: "Active",
            },
        },
        {
            _id: "TEL-003",
            mission_id: 2,
            temperature: 27.4,
            pressure: 102.1,
            velocity: 7.2,
            recorded_at: "2026-10-15T10:00:00Z",
            sensors: {
                temperature_sensor: "Active",
                pressure_sensor: "Active",
                velocity_sensor: "Inactive",
            },
        },
    ],

    mission_documents: [
        {
            _id: "DOC-001",
            mission_id: 1,
            title: "Mission Technical Report",
            document_type: "Technical",
            uploaded_by: "Engineering Department",
            metadata: {
                format: "PDF",
                version: 2,
                approved: true,
            },
        },
        {
            _id: "DOC-002",
            mission_id: 2,
            title: "Mission Safety Assessment",
            document_type: "Safety",
            uploaded_by: "Safety Department",
            metadata: {
                format: "PDF",
                version: 1,
                approved: false,
            },
        },
    ],
};

export default function MongoExplorer() {
    const collectionNames = Object.keys(collections);

    const [selectedCollection, setSelectedCollection] = useState(
        "mission_logs"
    );

    const [search, setSearch] = useState("");
    const [selectedDocument, setSelectedDocument] = useState(null);
    const [copied, setCopied] = useState(false);

    const documents = collections[selectedCollection];

    const filteredDocuments = documents.filter((document) =>
        JSON.stringify(document).toLowerCase().includes(search.toLowerCase())
    );

    const totalDocuments = Object.values(collections).reduce(
        (total, collection) => total + collection.length,
        0
    );

    const handleCopy = async () => {
        if (!selectedDocument) return;

        try {
            await navigator.clipboard.writeText(
                JSON.stringify(selectedDocument, null, 2)
            );

            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch {
            setCopied(false);
        }
    };

    return (
        <div className="space-y-6">

            <PageHeader
                title="MongoDB Explorer"
                description="Explore mission logs, telemetry records and mission documents."
            />

            {/* Statistics */}
            <div className="grid gap-4 sm:grid-cols-3">

                <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-slate-500">Collections</p>
                        <Database size={20} className="text-blue-600" />
                    </div>
                    <h3 className="mt-3 text-2xl font-semibold">
                        {collectionNames.length}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                        Available collections
                    </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-slate-500">Documents</p>
                        <FileJson size={20} className="text-emerald-600" />
                    </div>
                    <h3 className="mt-3 text-2xl font-semibold">
                        {totalDocuments}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                        Total sample documents
                    </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-slate-500">Selected Collection</p>
                        <Layers3 size={20} className="text-violet-600" />
                    </div>
                    <h3 className="mt-3 text-2xl font-semibold">
                        {documents.length}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                        Documents in current collection
                    </p>
                </div>

            </div>

            {/* Explorer Layout */}
            <div className="grid gap-5 lg:grid-cols-[240px_1fr]">

                {/* Collection Sidebar */}
                <div className="rounded-xl border border-slate-200 bg-white p-4">

                    <h3 className="mb-4 text-sm font-semibold text-slate-900">
                        Collections
                    </h3>

                    <div className="space-y-1">

                        {collectionNames.map((name) => (
                            <button
                                key={name}
                                onClick={() => {
                                    setSelectedCollection(name);
                                    setSelectedDocument(null);
                                    setSearch("");
                                }}
                                className={`flex w-full items-center justify-between rounded-lg px-3 py-3 text-left text-sm transition ${selectedCollection === name
                                        ? "bg-blue-50 font-medium text-blue-700"
                                        : "text-slate-600 hover:bg-slate-50"
                                    }`}
                            >
                                <span className="flex items-center gap-2">
                                    <Database size={16} />
                                    {name}
                                </span>

                                <span className="text-xs text-slate-400">
                                    {collections[name].length}
                                </span>
                            </button>
                        ))}

                    </div>

                    <div className="mt-6 rounded-lg bg-slate-50 p-3">
                        <p className="text-xs font-medium text-slate-700">
                            Database
                        </p>
                        <p className="mt-1 text-sm text-slate-500">
                            space_command
                        </p>
                        <span className="mt-2 inline-flex items-center gap-1.5 text-xs text-amber-600">
                            <span className="h-2 w-2 rounded-full bg-amber-500" />
                            Sample Data Mode
                        </span>
                    </div>

                </div>

                {/* Documents Area */}
                <div className="min-w-0 space-y-4">

                    {/* Collection Header */}
                    <div className="rounded-xl border border-slate-200 bg-white p-5">

                        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

                            <div>
                                <div className="flex items-center gap-2">
                                    <Database size={20} className="text-blue-600" />
                                    <h3 className="font-semibold text-slate-900">
                                        {selectedCollection}
                                    </h3>
                                </div>

                                <p className="mt-1 text-sm text-slate-500">
                                    {documents.length} documents in this collection
                                </p>
                            </div>

                            <div className="relative w-full sm:max-w-xs">
                                <Search
                                    size={17}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                                />

                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Search documents..."
                                    className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
                                />
                            </div>

                        </div>

                    </div>

                    {/* Document List */}
                    <div className="rounded-xl border border-slate-200 bg-white">

                        <div className="border-b border-slate-200 px-5 py-4">
                            <h3 className="font-semibold text-slate-900">
                                Documents
                            </h3>
                        </div>

                        <div className="divide-y divide-slate-100">

                            {filteredDocuments.map((document) => (
                                <button
                                    key={document._id}
                                    onClick={() => setSelectedDocument(document)}
                                    className={`flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition hover:bg-slate-50 ${selectedDocument?._id === document._id
                                            ? "bg-blue-50"
                                            : ""
                                        }`}
                                >

                                    <div className="flex min-w-0 items-center gap-3">
                                        <div className="rounded-lg bg-slate-100 p-2">
                                            <FileJson size={19} className="text-slate-600" />
                                        </div>

                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-medium text-slate-900">
                                                {document._id}
                                            </p>

                                            <p className="mt-1 truncate text-xs text-slate-500">
                                                {document.event ||
                                                    document.title ||
                                                    `Mission ${document.mission_id}`}
                                            </p>
                                        </div>
                                    </div>

                                    <ChevronRight
                                        size={17}
                                        className="shrink-0 text-slate-400"
                                    />

                                </button>
                            ))}

                            {filteredDocuments.length === 0 && (
                                <div className="px-5 py-12 text-center text-sm text-slate-500">
                                    No documents found.
                                </div>
                            )}

                        </div>

                    </div>

                    {/* JSON Viewer */}
                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">

                        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">

                            <div className="flex items-center gap-2">
                                <Braces size={18} className="text-violet-600" />
                                <h3 className="font-semibold text-slate-900">
                                    Document Viewer
                                </h3>
                            </div>

                            {selectedDocument && (
                                <button
                                    onClick={handleCopy}
                                    className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                                >
                                    <Copy size={14} />
                                    {copied ? "Copied!" : "Copy JSON"}
                                </button>
                            )}

                        </div>

                        <div className="bg-slate-950 p-5">

                            {selectedDocument ? (
                                <pre className="overflow-x-auto text-xs leading-6 text-emerald-300">
                                    {JSON.stringify(selectedDocument, null, 2)}
                                </pre>
                            ) : (
                                <div className="py-12 text-center text-sm text-slate-400">
                                    Select a document to inspect its JSON structure.
                                </div>
                            )}

                        </div>

                    </div>

                </div>

            </div>

        </div>
    );
}