import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Building2, Eye, Globe, Pencil, Plus, Trash2 } from "lucide-react";
import PageHeader from "../components/common/PageHeader";
import SearchBar from "../components/common/SearchBar";
import FilterDropdown from "../components/common/FilterDropdown";
import DataTable from "../components/common/DataTable";
import Pagination from "../components/common/Pagination";
import Modal from "../components/common/Modal";
import Button from "../components/common/Button";
import IconButton from "../components/common/IconButton";
import ConfirmationDialog from "../components/common/ConfirmationDialog";
import DetailCard from "../components/common/DetailCard";
import LoadingState from "../components/common/LoadingState";
import AgencyForm from "../components/forms/AgencyForm";
import { useOperations } from "../context/OperationsContext";
import useInitialLoad from "../hooks/useInitialLoad";
import { paginate } from "../utils/format";
import { validateAgency } from "../utils/validate";

const EMPTY = { Agency_Name: "", Country: "", Founded_Year: "" };
const PAGE_SIZE = 8;

export default function Agencies() {
  const loading = useInitialLoad();
  const { agencies, saveRecord, removeRecord } = useOperations();
  const [params] = useSearchParams();
  const [search, setSearch] = useState(params.get("q") || "");
  const [country, setCountry] = useState("all");
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [pendingDelete, setPendingDelete] = useState(null);

  useEffect(() => {
    const query = params.get("q");
    if (query) {
      setSearch(query);
      setPage(1);
    }
  }, [params]);

  const countries = useMemo(
    () => [...new Set(agencies.map((agency) => agency.Country))].sort(),
    [agencies]
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return agencies.filter((agency) => {
      const matchesQuery = `${agency.Agency_Name} ${agency.Country}`.toLowerCase().includes(query);
      const matchesCountry = country === "all" || agency.Country === country;
      return matchesQuery && matchesCountry;
    });
  }, [agencies, search, country]);

  const paged = paginate(filtered, page, PAGE_SIZE);

  const openAdd = () => {
    setForm(EMPTY);
    setErrors({});
    setModal("add");
  };

  const openEdit = (agency) => {
    setForm({ ...agency, Founded_Year: String(agency.Founded_Year) });
    setErrors({});
    setModal("edit");
  };

  const onChange = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "" }));
  };

  const submit = (event) => {
    event.preventDefault();
    const nextErrors = validateAgency(form);
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }
    const row = {
      Agency_Name: form.Agency_Name.trim(),
      Country: form.Country.trim(),
      Founded_Year: Number(form.Founded_Year),
    };
    if (modal === "edit") {
      saveRecord("agencies", { ...row, AgencyID: form.AgencyID }, `${row.Agency_Name} updated.`, "Agency", true);
    } else {
      saveRecord("agencies", row, `${row.Agency_Name} added.`, "Agency", false);
    }
    setModal(null);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Space Agencies" description="Manage and explore registered space agencies." />
        <LoadingState />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Space Agencies"
        description="Manage and explore registered space agencies."
        actions={<Button onClick={openAdd}><Plus size={16} /> Add Agency</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-sm text-slate-500">
            Total agencies
            <Building2 size={18} className="text-blue-700" />
          </div>
          <p className="mt-3 text-2xl font-semibold text-slate-900">{agencies.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-sm text-slate-500">
            Countries represented
            <Globe size={18} className="text-blue-700" />
          </div>
          <p className="mt-3 text-2xl font-semibold text-slate-900">{countries.length}</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 p-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Agency records</h3>
            <p className="mt-1 text-xs text-slate-500">Name, country, and year of establishment</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <FilterDropdown
              label="Country"
              value={country}
              onChange={(value) => { setCountry(value); setPage(1); }}
              options={[{ value: "all", label: "All countries" }, ...countries.map((item) => ({ value: item, label: item }))]}
            />
            <SearchBar value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Search agencies..." className="sm:w-64" />
          </div>
        </div>
        <DataTable
          rowKey="AgencyID"
          rows={paged.slice}
          emptyTitle="No agencies found"
          emptyDescription="Try a different name or country."
          columns={[
            { key: "AgencyID", header: "ID", render: (row) => `#${row.AgencyID}`, className: "text-slate-500" },
            { key: "Agency_Name", header: "Agency", render: (row) => <span className="font-medium text-slate-800">{row.Agency_Name}</span> },
            { key: "Country", header: "Country" },
            { key: "Founded_Year", header: "Founded" },
            {
              key: "actions",
              header: "Actions",
              render: (row) => (
                <div className="flex items-center gap-1" onClick={(event) => event.stopPropagation()}>
                  <IconButton label="View agency" onClick={() => setModal(row)}><Eye size={16} /></IconButton>
                  <IconButton label="Edit agency" onClick={() => openEdit(row)}><Pencil size={16} /></IconButton>
                  <IconButton label="Delete agency" tone="danger" onClick={() => setPendingDelete(row)}><Trash2 size={16} /></IconButton>
                </div>
              ),
            },
          ]}
        />
        <Pagination page={paged.page} pages={paged.pages} total={paged.total} pageSize={PAGE_SIZE} onPageChange={setPage} />
      </div>

      <Modal
        open={modal === "add" || modal === "edit"}
        title={modal === "add" ? "Add agency" : "Edit agency"}
        onClose={() => setModal(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button>
            <Button type="submit" form="agency-form">{modal === "add" ? "Add agency" : "Save changes"}</Button>
          </>
        }
      >
        <form id="agency-form" onSubmit={submit}>
          <AgencyForm form={form} errors={errors} onChange={onChange} />
        </form>
      </Modal>

      <Modal open={modal && modal !== "add" && modal !== "edit"} title="Agency details" onClose={() => setModal(null)} footer={<Button variant="secondary" onClick={() => setModal(null)}>Close</Button>}>
        {modal && modal !== "add" && modal !== "edit" && (
          <div className="grid gap-3">
            <DetailCard label="Agency" value={modal.Agency_Name} />
            <DetailCard label="Country" value={modal.Country} />
            <DetailCard label="Founded" value={modal.Founded_Year} />
            <DetailCard label="Agency ID" value={`#${modal.AgencyID}`} />
          </div>
        )}
      </Modal>

      <ConfirmationDialog
        open={Boolean(pendingDelete)}
        title="Delete agency"
        message={pendingDelete ? `Delete ${pendingDelete.Agency_Name}? This cannot be undone.` : ""}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => {
          removeRecord("agencies", pendingDelete.AgencyID, pendingDelete.Agency_Name, "Agency");
          setPendingDelete(null);
        }}
      />
    </div>
  );
}
