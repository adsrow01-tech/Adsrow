import AdminOverviewView from "./AdminOverview";
import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { Building2, CalendarDays, ChartColumn, Grid3X3, Inbox, Monitor, BookOpen, Briefcase, LayoutDashboard, LifeBuoy, LogOut, Menu, MessageSquare, MonitorSmartphone, RefreshCw, Search, Settings, ShieldAlert, UsersRound, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { fetchAdminRequests, fetchAdminScreens, fetchAdminUsers, isCurrentUserAdmin, updateAdminRequestStatus } from "../lib/adminData";
import AdminBlogManagement from "./AdminBlogManagement";
import PropertyAdmin from "./PropertyAdmin";

const inventorySections = [
  { id: "properties", label: "Properties", icon: Building2 },
  { id: "property-screens", label: "Screen Management", icon: Monitor },
  { id: "slots", label: "Slot Management", icon: Grid3X3 },
  { id: "enquiries", label: "Enquiries", icon: Inbox },
  { id: "bookings", label: "Bookings", icon: CalendarDays },
  { id: "analytics", label: "Analytics", icon: ChartColumn },
];


const ADMIN_SECTIONS = [
  { id: "overview", label: "Dashboard", icon: LayoutDashboard },
  ...inventorySections,
  { id: "contact", label: "Advertiser Enquiries", icon: MessageSquare },
  { id: "partner", label: "Venue Partner Requests", icon: Briefcase },
  { id: "support", label: "Creative Support", icon: LifeBuoy },
  { id: "screens", label: "Screens", icon: MonitorSmartphone },
  { id: "users", label: "Users", icon: UsersRound },
  { id: "blog", label: "Blog Management", icon: BookOpen },
  { id: "settings", label: "Settings", icon: Settings },
];
const REQUEST_SECTIONS = ["contact", "partner", "support"];
const REQUEST_SECTION_TITLES = { contact: "Advertiser enquiries", partner: "Venue partner requests", support: "Creative support requests" };
const STATUS_LABEL = { pending: "Pending", in_progress: "In progress", resolved: "Resolved", live: "Live", inactive: "Inactive", active: "Active", suspended: "Suspended" };

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function formatDateTime(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}


function AdminBadge({ status }) {
  return <span className="admin-badge" data-status={status}>{STATUS_LABEL[status] ?? status}</span>;
}

function AdminPageHead({ title, note, action }) {
  return <div className="admin-page-head"><div><h1>{title}</h1>{note && <p>{note}</p>}</div>{action}</div>;
}

function AdminError({ error, onRetry }) {
  const raw = error?.message ?? "Unknown database error.";
  // The migrations that create the dashboard tables may not be applied yet.
  const notReady = /row-level security|schema cache|does not exist|Could not find/i.test(raw);
  return (
    <div className="admin-alert" role="alert">
      <ShieldAlert size={20} />
      <div>
        <strong>{notReady ? "Database structures are not ready yet." : "The dashboard could not load this data."}</strong>
        <p>{notReady ? "Apply the prepared migrations in supabase/migrations before using the dashboard." : raw}</p>
      </div>
      {onRetry && <button type="button" className="button admin-refresh" onClick={onRetry}>Retry <RefreshCw size={15} /></button>}
    </div>
  );
}

function AdminEmpty({ title, note }) {
  return <div className="admin-empty"><strong>{title}</strong>{note && <p>{note}</p>}</div>;
}

function AdminSkeleton({ rows = 6, cols = 5 }) {
  return (
    <div className="admin-tablewrap" aria-busy="true" aria-label="Loading dashboard data">
      <table className="admin-table">
        <thead><tr>{Array.from({ length: cols }, (_, index) => <th key={index}><span className="admin-skeleton" style={{ width: "70%" }} /></th>)}</tr></thead>
        <tbody>{Array.from({ length: rows }, (_, rowIndex) => <tr key={rowIndex}>{Array.from({ length: cols }, (_, colIndex) => <td key={colIndex}><span className="admin-skeleton" style={{ width: `${60 + ((rowIndex + colIndex) % 3) * 15}%` }} /></td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

function AdminToolbar({ query, onQuery, placeholder, status, onStatus, statuses, sortDescending, onSortToggle, sortLabel }) {
  return (
    <div className="admin-toolbar">
      <label className="admin-search"><Search size={16} /><input value={query} onChange={(event) => onQuery(event.target.value)} placeholder={placeholder} aria-label={placeholder} /></label>
      <label className="admin-select">Status
        <select value={status} onChange={(event) => onStatus(event.target.value)}>
          <option value="all">All</option>
          {statuses.map((value) => <option key={value} value={value}>{STATUS_LABEL[value] ?? value}</option>)}
        </select>
      </label>
      {sortLabel && <button type="button" className="admin-sort" onClick={onSortToggle}>Date: {sortDescending ? "newest first" : "oldest first"}</button>}
    </div>
  );
}

/* ------------------------------- Requests -------------------------------- */

function AdminRequestsView({ requestType, userId }) {
  const [state, setState] = useState({ loading: true, error: null, rows: [] });
  const [reloadKey, setReloadKey] = useState(0);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortAscending, setSortAscending] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [savingId, setSavingId] = useState(null);
  const [saveError, setSaveError] = useState(null);

  useEffect(() => {
    let current = true;
    setState((existing) => ({ ...existing, loading: true, error: null }));
    fetchAdminRequests(requestType).then((result) => {
      if (!current) return;
      setState({ loading: false, error: result.error, rows: result.data ?? [] });
    });
    return () => { current = false; };
  }, [reloadKey, requestType]);

  const rows = state.rows
    .filter((row) => statusFilter === "all" || row.status === statusFilter)
    .filter((row) => {
      if (!query.trim()) return true;
      const haystack = `${row.name} ${row.email} ${row.phone} ${row.message}`.toLowerCase();
      return haystack.includes(query.trim().toLowerCase());
    })
    .toSorted((left, right) => (sortAscending ? new Date(left.created_at) - new Date(right.created_at) : new Date(right.created_at) - new Date(left.created_at)));

  async function setStatus(row, next) {
    if (row.status === next) return;
    setSavingId(row.id);
    setSaveError(null);
    const result = await updateAdminRequestStatus(row.id, next, userId);
    setSavingId(null);
    if (result.error) { setSaveError(result.error); return; }
    setState((existing) => ({ ...existing, rows: existing.rows.map((item) => (item.id === row.id ? { ...item, status: next } : item)) }));
  }

  if (state.loading) return <><AdminPageHead title={REQUEST_SECTION_TITLES[requestType]} note="Loading live records..." /><AdminSkeleton rows={6} cols={6} /></>;
  return <>
    <AdminPageHead title={REQUEST_SECTION_TITLES[requestType]} note="Records are submitted by the public enquiry forms and stored in the requests table." />
    {state.error && <AdminError error={state.error} onRetry={() => setReloadKey((value) => value + 1)} />}
    {!state.error && <>
      <AdminToolbar query={query} onQuery={setQuery} placeholder="Search name, email, phone or message" status={statusFilter} onStatus={setStatusFilter} statuses={["pending", "in_progress", "resolved"]} sortDescending={!sortAscending} onSortToggle={() => setSortAscending((value) => !value)} sortLabel="date" />
      {saveError && <div className="admin-alert" role="alert"><ShieldAlert size={20} /><div><strong>Could not update the status.</strong><p>{saveError.message ?? "The database rejected the change."}</p></div></div>}
      {rows.length === 0
        ? (query || statusFilter !== "all")
          ? <AdminEmpty title="No matching records." note="Adjust the search or status filter." />
          : <AdminEmpty title="No requests recorded yet." note="Public form submissions will appear here as they arrive." />
        : <div className="admin-tablewrap"><table className="admin-table">
      <thead><tr><th scope="col">Name</th><th scope="col">Email</th><th scope="col">Phone</th><th scope="col">Message</th><th scope="col">Submitted</th><th scope="col">Status</th><th scope="col">Actions</th></tr></thead>
      <tbody>{rows.map((row) => <AdminRequestRow key={row.id} row={row} expanded={expandedId === row.id} onToggle={() => setExpandedId(expandedId === row.id ? null : row.id)} saving={savingId === row.id} onSetStatus={(next) => setStatus(row, next)} />)}</tbody>
    </table></div>}
    </>}
  </>;
}

function AdminRequestRow({ row, expanded, onToggle, saving, onSetStatus }) {
  return <>
    <tr>
      <td data-title="Name">{row.name || "—"}</td>
      <td data-title="Email">{row.email || "—"}</td>
      <td data-title="Phone">{row.phone || "—"}</td>
      <td data-title="Message"><span className="admin-message-cell">{row.message || "—"}</span></td>
      <td data-title="Submitted">{formatDateTime(row.created_at)}</td>
      <td data-title="Status"><AdminBadge status={row.status} /></td>
      <td data-title="Actions"><button type="button" className="admin-link" aria-expanded={expanded} onClick={onToggle}>{expanded ? "Close" : "View"}</button></td>
    </tr>
    {expanded && <tr className="admin-detail-row"><td colSpan={7}>
      <div className="admin-detail">
        <p><strong>Message</strong><br />{row.message || "—"}</p>
        {row.details && Object.keys(row.details).length > 0 && (
          <p><strong>Extra details</strong><br />{Object.entries(row.details).filter(([, value]) => value != null && value !== "").map(([key, value]) => `${key}: ${String(value)}`).join(" · ") || "—"}</p>
        )}
        <p><strong>Record</strong><br />ID #{row.id} · last updated {formatDateTime(row.updated_at)}</p>
        <div className="admin-status-picker" aria-label="Set request status">
          <span>Status:</span>
          {["pending", "in_progress", "resolved"].map((next) => (
            <button key={next} type="button" disabled={saving || row.status === next} data-current={row.status === next || undefined} onClick={() => onSetStatus(next)}>{STATUS_LABEL[next]}</button>
          ))}
        </div>
      </div>
    </td></tr>}
  </>;
}

/* ------------------------------- Screens --------------------------------- */

function AdminScreensView() {
  const [state, setState] = useState({ loading: true, error: null, rows: [] });
  const [reloadKey, setReloadKey] = useState(0);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  useEffect(() => {
    let current = true;
    setState((existing) => ({ ...existing, loading: true, error: null }));
    fetchAdminScreens().then((result) => {
      if (!current) return;
      setState({ loading: false, error: result.error, rows: result.data ?? [] });
    });
    return () => { current = false; };
  }, [reloadKey]);

  const rows = state.rows
    .filter((row) => statusFilter === "all" || row.status === statusFilter)
    .filter((row) => !(query.trim()) || `${row.name} ${row.location} ${row.owner}`.toLowerCase().includes(query.trim().toLowerCase()));

  if (state.loading) return <><AdminPageHead title="Screens" note="Loading the screen inventory…" /><AdminSkeleton rows={6} cols={6} /></>;
  return <>
    <AdminPageHead title="Screens" note="A screen is counted as live only when its database status says so." />
    {state.error && <AdminError error={state.error} onRetry={() => setReloadKey((value) => value + 1)} />}
    {!state.error && <>
      <AdminToolbar query={query} onQuery={setQuery} placeholder="Search name, location or owner" status={statusFilter} onStatus={setStatusFilter} statuses={["live", "pending", "inactive"]} />
      {rows.length === 0
        ? (query || statusFilter !== "all")
          ? <AdminEmpty title="No matching screens." note="Adjust the search or status filter." />
          : <AdminEmpty title="The screen inventory is empty." note="Once the screens table is populated, every screen record will appear here." />
        : <div className="admin-tablewrap"><table className="admin-table">
          <thead><tr><th scope="col">ID</th><th scope="col">Screen name</th><th scope="col">Location</th><th scope="col">Owner</th><th scope="col">Created</th><th scope="col">Status</th></tr></thead>
          <tbody>{rows.map((row) => <tr key={row.id}><td data-title="ID">#{row.id}</td><td data-title="Name">{row.name || "—"}</td><td data-title="Location">{row.location || "—"}</td><td data-title="Owner">{row.owner || "—"}</td><td data-title="Created">{formatDate(row.created_at)}</td><td data-title="Status"><AdminBadge status={row.status} /></td></tr>)}</tbody>
        </table></div>}
    </>}
  </>;
}

/* -------------------------------- Users ---------------------------------- */

function AdminUsersView() {
  const [state, setState] = useState({ loading: true, error: null, rows: [], adminIds: [] });
  const [reloadKey, setReloadKey] = useState(0);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [expandedId, setExpandedId] = useState(null);
  useEffect(() => {
    let current = true;
    setState((existing) => ({ ...existing, loading: true, error: null }));
    fetchAdminUsers().then(([profiles, adminGrants]) => {
      if (!current) return;
      const error = profiles.error ?? adminGrants.error;
      setState({ loading: false, error, rows: profiles.data ?? [], adminIds: (adminGrants.data ?? []).map((grant) => grant.user_id) });
    });
    return () => { current = false; };
  }, [reloadKey]);

  const rows = state.rows
    .filter((row) => statusFilter === "all" || row.status === statusFilter)
    .filter((row) => !(query.trim()) || `${row.email} ${row.display_name}`.toLowerCase().includes(query.trim().toLowerCase()));

  if (state.loading) return <><AdminPageHead title="Users" note="Loading registered accounts…" /><AdminSkeleton rows={6} cols={6} /></>;
  return <>
    <AdminPageHead title="Users" note="Account records synced from Supabase Auth. Passwords and tokens are never surfaced here." />
    {state.error && <AdminError error={state.error} onRetry={() => setReloadKey((value) => value + 1)} />}
    {!state.error && <>
      <AdminToolbar query={query} onQuery={setQuery} placeholder="Search email or name" status={statusFilter} onStatus={setStatusFilter} statuses={["active", "suspended"]} />
      {rows.length === 0
        ? (query || statusFilter !== "all")
          ? <AdminEmpty title="No matching users." note="Adjust the search or status filter." />
          : <AdminEmpty title="No registered users yet." note="New accounts will appear here as they sign up." />
        : <div className="admin-tablewrap"><table className="admin-table">
          <thead><tr><th scope="col">Email</th><th scope="col">Registered</th><th scope="col">Last sign-in</th><th scope="col">Confirmed</th><th scope="col">Status</th><th scope="col">Role</th></tr></thead>
          <tbody>{rows.map((row) => <AdminUserRow key={row.user_id} row={row} isAdmin={state.adminIds.includes(row.user_id)} expanded={expandedId === row.user_id} onToggle={() => setExpandedId(expandedId === row.user_id ? null : row.user_id)} />)}</tbody>
        </table></div>}
    </>}
  </>;
}

function AdminUserRow({ row, isAdmin, expanded, onToggle }) {
  return <>
    <tr>
      <td data-title="Email">{row.email || "—"}</td>
      <td data-title="Registered">{formatDate(row.created_at)}</td>
      <td data-title="Last sign-in">{formatDate(row.last_sign_in_at)}</td>
      <td data-title="Confirmed">{row.email_confirmed ? "Yes" : "No"}</td>
      <td data-title="Status"><AdminBadge status={row.status} /></td>
      <td data-title="Role">{isAdmin ? "Admin" : "User"}</td>
    </tr>
    {expanded && <tr className="admin-detail-row"><td colSpan={6}><div className="admin-detail">
      <p><strong>Account ID</strong><br />{row.user_id}</p>
      {row.display_name && <p><strong>Display name</strong><br />{row.display_name}</p>}
      <p><strong>Latest sign-in</strong><br />{formatDateTime(row.last_sign_in_at)}</p>
    </div></td></tr>}
  </>;
}

/* ------------------------------- Settings -------------------------------- */

function AdminSettingsView({ user }) {
  return <>
    <AdminPageHead title="Settings" note="Administrative context for this dashboard session." />
    <section className="admin-panel">
      <h2>Signed-in administrator</h2>
      <p className="admin-kv"><span>Email</span><strong>{user.email}</strong></p>
      <p className="admin-kv"><span>Account ID</span><strong>{user.id}</strong></p>
      <p className="admin-kv"><span>Email status</span><strong>{user.email_confirmed_at ? "Verified" : "Unverified"}</strong></p>
    </section>
    <section className="admin-panel">
      <h2>Where this data comes from</h2>
      <p>The overview, requests, screens and user pages read directly from the <code>requests</code>, <code>screens</code>, <code>profiles</code> and <code>admin_users</code> tables. Nothing is cached or hardcoded.</p>
      <p>Access is enforced by Supabase row-level security: every query is checked against the <code>admin_users</code> grants table, so a non-admin account with the page open still cannot read any dashboard row.</p>
      <p>Admin status can only be granted from the database console with service-role access; there is no page or API that can promote an account.</p>
    </section>
    <section className="admin-panel">
      <h2>Related Adsrow links</h2>
      <p><Link to="/" className="admin-link">Public website</Link></p>
    </section>
  </>;
}

/* ------------------------------ Entry point ------------------------------ */

export function ProtectedAdminPage() {
  const { user, loading } = useAuth();
  const [isAdmin, setIsAdmin] = useState(null); // null = checking with the database
  const userId = user?.id;
  useEffect(() => {
    if (!userId) {
      setIsAdmin(null);
      return;
    }
    let current = true;
    isCurrentUserAdmin().then((result) => { if (current) setIsAdmin(result); });
    return () => { current = false; };
  }, [userId]);

  if (loading || (user && isAdmin === null)) {
    return <div className="admin-gate"><p>Checking your credentials…</p></div>;
  }
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent("/admin")}`} replace />;
  if (!user.email_confirmed_at) return <Navigate to={`/login?message=${encodeURIComponent("Please verify your email before opening the dashboard.")}`} replace />;
  if (!isAdmin) {
    return <div className="admin-gate">
      <ShieldAlert size={26} />
      <h1>Access restricted</h1>
      <p>This area is reserved for Adsrow administrators. If you believe you should have access, contact Adsrow support.</p>
      <p className="admin-gate-account">Signed in as {user.email}</p>
      <Link to="/" className="button">← Back to Adsrow</Link>
    </div>;
  }
  return <AdminDashboard user={user} />;
}

function AdminDashboard({ user }) {
  const [blogDirty, setBlogDirty] = useState(false);
  function guardBlog(event) {
    if (section !== "blog" || !blogDirty || !event.target.closest("a, .admin-nav-item, .admin-mobile-logout")) return;
    if (!window.confirm("Discard unsaved blog changes?")) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  const [searchParams, setSearchParams] = useSearchParams();
  const { signOut, signingOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuToggleRef = useRef(null);
  const requested = searchParams.get("page");
  const section = ADMIN_SECTIONS.some((entry) => entry.id === requested) ? requested : "overview";
  useEffect(() => { if (section !== "blog") setBlogDirty(false); }, [section]);
  const inventorySection = inventorySections.find((item) => item.id === section);
  function openSection(id) {
    setSearchParams(id === "overview" ? {} : { page: id });
    setMenuOpen(false);
    menuToggleRef.current?.focus();
  }
  function closeMenu() {
    setMenuOpen(false);
    menuToggleRef.current?.focus();
  }

  useEffect(() => {
    if (!menuOpen || !window.matchMedia("(max-width: 600px)").matches) return undefined;
    const previousOverflow = document.body.style.overflow;
    const previousOverscroll = document.body.style.overscrollBehavior;
    document.body.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "none";
    const closeOnEscape = (event) => {
      if (event.key === "Escape") closeMenu();
      if (event.key !== "Tab") return;
      const drawer = document.querySelector("#admin-mobile-drawer");
      const focusable = [...(drawer?.querySelectorAll('button:not(:disabled)') ?? [])]
        .filter((element) => element.getClientRects().length > 0);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    const closeOnDesktopResize = () => {
      if (window.innerWidth > 600) setMenuOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    window.addEventListener("resize", closeOnDesktopResize);
    document.querySelector("#admin-mobile-drawer .admin-nav-item")?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.overscrollBehavior = previousOverscroll;
      window.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("resize", closeOnDesktopResize);
    };
  }, [menuOpen]);

  return (
    <div className="admin-shell" data-menu-open={menuOpen || undefined}>
      <aside className="admin-sidebar" onClickCapture={guardBlog}>
        <Link to="/" className="admin-brand" aria-label="Adsrow home"><img src="/brand/adsrow-logo-white.png" alt="Adsrow" width={149} height={32} /></Link>
        <button
          ref={menuToggleRef}
          type="button"
          className="admin-menu-toggle"
          aria-label={menuOpen ? "Close admin navigation" : "Open admin navigation"}
          aria-expanded={menuOpen}
          aria-controls="admin-mobile-drawer"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={21} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}
        </button>
        {menuOpen && <button type="button" className="admin-menu-backdrop" aria-label="Close admin navigation" onClick={closeMenu} />}
        <div className="admin-mobile-drawer" id="admin-mobile-drawer" role="dialog" aria-label="Admin navigation" aria-modal={menuOpen || undefined} hidden={!menuOpen}>
          <nav className="admin-nav" aria-label="Admin sections">
            {ADMIN_SECTIONS.map(({ id, label, icon: Icon }) => (
              <button key={id} type="button" className="admin-nav-item" aria-current={section === id ? "page" : undefined} onClick={() => openSection(id)}>
                <Icon size={17} aria-hidden="true" />{label}
              </button>
            ))}
          </nav>
          <div className="admin-sidebar-footer">
            <span>Signed in as</span>
            <strong>{user.email}</strong>
            <button type="button" className="admin-mobile-logout" onClick={() => void signOut()} disabled={signingOut}>
              <LogOut size={17} aria-hidden="true" />{signingOut ? "Signing out…" : "Log out"}
            </button>
          </div>
        </div>
      </aside>
      <main className="admin-main">
        {inventorySection ? <PropertyAdmin key={section} title={inventorySection.label} section={section} Skeleton={AdminSkeleton} ErrorPanel={AdminError} />
          : REQUEST_SECTIONS.includes(section) ? <AdminRequestsView key={section} requestType={section} userId={user.id} />
          : section === "screens" ? <AdminScreensView />
          : section === "users" ? <AdminUsersView />
          : section === "blog" ? <AdminBlogManagement user={user} dirty={blogDirty} setDirty={setBlogDirty} />
          : section === "settings" ? <AdminSettingsView user={user} />
          : <AdminOverviewView />}
      </main>
    </div>
  );
}
