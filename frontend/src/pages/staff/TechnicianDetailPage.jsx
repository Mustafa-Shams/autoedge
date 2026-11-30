import { useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Plus, X } from "lucide-react";
import { staffApi } from "../../api/staffApi";
import BackButton from "../../components/common/BackButton";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import ErrorState from "../../components/common/ErrorState";
import PageHeader from "../../components/common/PageHeader";
import Panel from "../../components/common/Panel";
import StatusBadge from "../../components/common/StatusBadge";
import { apiError } from "../../utils/apiError";
import { dateAtTime, loadErrorText, moneyInputValue } from "../../utils/listText";
import { Alert, Button, SlantButton } from "../../ui/kit";
import { StaffField } from "./StaffFields";
import { focusFirstError, validateTechnicianProfile } from "../../utils/staffValidation";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const SPECIALTIES = ["General", "Mechanic", "Electrician", "AC Specialist", "Body & Paint", "Tyre & Alignment"];

/* Technician profile (Phase 9c): same fields, rules and request; kit fields, day chips, skill tags, shared dates. */
export default function TechnicianDetailPage() {
  const { id } = useParams();
  const query = useQuery({ queryKey: ["technician-profile", id], queryFn: () => staffApi.technician(id) });
  const back = <BackButton fallback="/staff?tab=technicians" label="Back to Technicians" className="mb-2" />;
  if (query.isLoading) return <LoadingSpinner message="Loading this profile…" rows={6} />;
  if (query.isError) return (
    <div className="max-w-4xl">
      <PageHeader back={back} eyebrow="Technician" title={`Technician #${id}`} />
      <ErrorState message={loadErrorText("this technician profile")} onRetry={() => query.refetch()} />
    </div>
  );
  return <TechnicianProfile key={id} profile={query.data} back={back} />;
}

function TechnicianProfile({ profile, back }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(profile);
  const [skill, setSkill] = useState("");
  const [photoFailed, setPhotoFailed] = useState(false);
  const [errors, setErrors] = useState({});
  const formRef = useRef(null);
  const skills = (form.skills ?? "").split(",").map((item) => item.trim()).filter(Boolean);
  const days = (form.working_days ?? "").split(",").map((day) => day.trim());
  const specialties = Array.from(new Set([...SPECIALTIES, profile.specialty]));
  const photoUrl = /^https?:\/\//i.test(form.photo_url ?? "") ? form.photo_url : "";
  const save = useMutation({
    mutationFn: (payload) => staffApi.updateTechnician(profile.user_id, payload),
    onSuccess: (saved) => {
      setForm((previous) => ({ ...previous, ...saved }));
      queryClient.invalidateQueries({ queryKey: ["technician-profile", profile.user_id.toString()] });
      queryClient.invalidateQueries({ queryKey: ["technician-profiles"] });
      queryClient.invalidateQueries({ queryKey: ["staff-users"] });
      queryClient.invalidateQueries({ queryKey: ["staff-user", profile.user_id.toString()] });
    },
  });

  function change(field, value) {
    setForm((previous) => ({ ...previous, [field]: value }));
    if (errors[field]) setErrors((previous) => ({ ...previous, [field]: undefined }));
  }

  function addSkill() {
    const added = skill.split(",").map((item) => item.trim()).filter(Boolean);
    change("skills", Array.from(new Set([...skills, ...added])).join(", "));
    setSkill("");
  }

  function submit(event) {
    event.preventDefault();
    const found = validateTechnicianProfile(form);
    setErrors(found);
    if (Object.keys(found).length) {
      focusFirstError(formRef.current, found);
      return;
    }
    const fields = ["full_name", "phone", "specialty", "years_experience", "certifications", "skills",
      "working_days", "working_hours", "hourly_rate", "is_bookable", "photo_url", "bio"];
    const payload = Object.fromEntries(fields.map((field) => [field, form[field] === "" ? null : form[field]]));
    if (skill.trim()) payload.skills = Array.from(new Set([...skills, ...skill.split(",").map((item) => item.trim()).filter(Boolean)])).join(", ");
    save.mutate(payload);
    setSkill("");
  }

  return (
    <div className="max-w-4xl">
      <PageHeader back={back} eyebrow="Technician" title={profile.full_name} description={profile.specialty}
        actions={<Link className="ae-link inline-flex min-h-[44px] items-center text-sm font-semibold" to={"/staff/" + profile.user_id}>View staff account ›</Link>} />

      <form ref={formRef} noValidate onSubmit={submit} className="space-y-6">
        <Panel title="Technician profile">
          <div className="grid gap-5 sm:grid-cols-2">
            <StaffField label="Full name" required error={errors.full_name}>
              <input className="input" name="full_name" value={form.full_name} required maxLength={100} placeholder="e.g. Tom Mechanic" aria-invalid={Boolean(errors.full_name)}
                onChange={(e) => change("full_name", e.target.value)} />
            </StaffField>
            <StaffField label="Phone">
              <input className="input" type="tel" value={form.phone ?? ""} maxLength={20} placeholder="e.g. +1-555-0101" onChange={(e) => change("phone", e.target.value)} />
            </StaffField>
            <StaffField label="Specialty">
              <select className="input" value={form.specialty} onChange={(e) => change("specialty", e.target.value)}>
                {specialties.map((name) => <option key={name}>{name}</option>)}
              </select>
            </StaffField>
            <StaffField label="Years of experience" required error={errors.years_experience}>
              <input className="input" name="years_experience" type="number" min="0" max="80" required value={form.years_experience} placeholder="e.g. 6"
                aria-invalid={Boolean(errors.years_experience)}
                onChange={(e) => change("years_experience", e.target.value)} />
            </StaffField>
            <StaffField label="Certifications">
              <input className="input" value={form.certifications ?? ""} maxLength={1000} placeholder="e.g. ASE Master Technician" onChange={(e) => change("certifications", e.target.value)} />
            </StaffField>
            <StaffField label="Hourly rate (USD)" error={errors.hourly_rate}>
              <input className="input" name="hourly_rate" aria-invalid={Boolean(errors.hourly_rate)} type="number" min="0" max="99999999.99" step="0.01" value={form.hourly_rate ?? ""} placeholder="e.g. 45.00"
                onChange={(e) => change("hourly_rate", e.target.value)} onBlur={(e) => change("hourly_rate", moneyInputValue(e.target.value))} />
            </StaffField>
            <StaffField label="Working hours">
              <input className="input" value={form.working_hours ?? ""} maxLength={30} placeholder="e.g. 09:00–17:00"
                onChange={(e) => change("working_hours", e.target.value)} />
            </StaffField>
            <StaffField label="Bookable">
              <select className="input" value={form.is_bookable ? "yes" : "no"} onChange={(e) => change("is_bookable", e.target.value === "yes")}>
                <option value="yes">Yes</option><option value="no">No</option>
              </select>
            </StaffField>
          </div>

          <fieldset className="mt-6">
            <legend className="ae-label mb-2 text-ink-muted">Working days</legend>
            <div className="flex flex-wrap gap-2">
              {DAYS.map((day) => {
                const on = days.includes(day);
                return (
                  <label key={day} className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-ae-sm border px-3 text-sm font-semibold transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus ${
                    on ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink hover:border-ink"}`}>
                    <input type="checkbox" className="sr-only" checked={on} onChange={() => {
                      change("working_days", DAYS.filter((option) => option === day ? !days.includes(day) : days.includes(option)).join(", "));
                    }} />
                    {on && <CheckCircle2 aria-hidden="true" className="h-4 w-4" />}{day}
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="mt-6">
            <div className="flex items-end gap-3">
              <StaffField label="Skill" className="flex-1" hint="Press Enter or Add skill. Separate several with commas.">
                <input className="input" value={skill} maxLength={100} placeholder="e.g. Diagnostics" onChange={(e) => setSkill(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addSkill(); } }} />
              </StaffField>
              <Button type="button" variant="outline" onClick={addSkill} className="mb-7" icon={<Plus aria-hidden="true" className="h-4 w-4" />}>Add skill</Button>
            </div>
            {skills.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-2" aria-label="Skills">
                {skills.map((tag) => (
                  <li key={tag} className="inline-flex items-center gap-1 rounded-full border border-line bg-ink/[0.04] py-1 pl-3 pr-1 text-sm text-ink">
                    {tag}
                    <button type="button" className="inline-flex h-7 w-7 items-center justify-center rounded-full text-ink-muted hover:bg-ink/10 hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus"
                      aria-label={"Remove " + tag} onClick={() => change("skills", skills.filter((item) => item !== tag).join(", "))}>
                      <X aria-hidden="true" className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-[1fr_auto] sm:items-start">
            <StaffField label="Photo URL" error={errors.photo_url}>
              <input className="input" name="photo_url" aria-invalid={Boolean(errors.photo_url)} type="url" value={form.photo_url ?? ""} placeholder="e.g. https://…" onChange={(e) => {
                setPhotoFailed(false);
                change("photo_url", e.target.value);
              }} />
            </StaffField>
            {photoUrl && !photoFailed && <img src={photoUrl} onError={() => setPhotoFailed(true)}
              className="h-28 w-28 rounded-ae-sm border border-line object-cover" alt="Technician photo preview" />}
            {photoFailed && <p className="text-sm text-ink-muted sm:pt-8">Photo preview unavailable.</p>}
          </div>
          <StaffField label="Bio" className="mt-5">
            <textarea className="input" rows={4} maxLength={3000} value={form.bio ?? ""} placeholder="e.g. Ten years with European cars, specialist in hybrids." onChange={(e) => change("bio", e.target.value)} />
          </StaffField>

          {save.isSuccess && <Alert tone="success" className="mt-5">Profile saved.</Alert>}
          {save.isError && <Alert tone="error" className="mt-5">{apiError(save.error, "Could not save profile.")}</Alert>}
          <div className="ae-modal-footer mt-5 border-t border-line pt-5">
            <SlantButton type="submit" loading={save.isPending} loadingLabel="Saving…">Save profile</SlantButton>
          </div>
        </Panel>
      </form>

      <Panel title="Upcoming bookings" className="mt-6">
        {profile.upcoming_bookings.length === 0 ? <p className="text-sm text-ink-muted">No upcoming bookings.</p> : (
          <ul className="divide-y divide-line text-sm">
            {profile.upcoming_bookings.map((booking) => (
              <li key={booking.booking_id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <span className="flex flex-wrap items-center gap-2 text-ink">{booking.service_type}<StatusBadge status={booking.status} /></span>
                <span className="ae-tabular text-ink-muted">{dateAtTime(booking.booking_date, booking.time_slot)}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
