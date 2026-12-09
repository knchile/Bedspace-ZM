"use client";
import { ActionForm, FieldError } from "@/components/forms/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { updateStudentProfile } from "@/server/actions/profile";

type D = Record<"name" | "phone" | "whatsapp" | "institutionId" | "programme" | "yearOfStudy" | "gender" | "bio", string>;

export function StudentProfileForm({ defaults: d, institutions }: { defaults: D; institutions: { id: string; label: string }[] }) {
  return (
    <ActionForm action={updateStudentProfile} className="grid max-w-2xl gap-4 rounded-2xl border bg-white p-5 shadow-card sm:p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5"><Label htmlFor="name">Full name</Label><Input id="name" name="name" defaultValue={d.name} required /><FieldError name="name" /></div>
        <div className="grid gap-1.5"><Label htmlFor="phone">Phone</Label><Input id="phone" name="phone" type="tel" defaultValue={d.phone} required /><FieldError name="phone" /></div>
        <div className="grid gap-1.5"><Label htmlFor="whatsapp">WhatsApp (optional)</Label><Input id="whatsapp" name="whatsapp" type="tel" defaultValue={d.whatsapp} /><FieldError name="whatsapp" /></div>
        <div className="grid gap-1.5"><Label htmlFor="gender">Gender (optional)</Label>
          <NativeSelect id="gender" name="gender" defaultValue={d.gender}><option value="">Prefer not to say</option><option value="female">Female</option><option value="male">Male</option></NativeSelect>
        </div>
      </div>
      <div className="grid gap-1.5"><Label htmlFor="institutionId">University / college</Label>
        <NativeSelect id="institutionId" name="institutionId" defaultValue={d.institutionId}><option value="">Select institution</option>{institutions.map((i) => <option key={i.id} value={i.id}>{i.label}</option>)}</NativeSelect>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5"><Label htmlFor="programme">Programme of study</Label><Input id="programme" name="programme" defaultValue={d.programme} /></div>
        <div className="grid gap-1.5"><Label htmlFor="yearOfStudy">Year of study</Label>
          <NativeSelect id="yearOfStudy" name="yearOfStudy" defaultValue={d.yearOfStudy}><option value="">—</option>{[1, 2, 3, 4, 5, 6, 7].map((y) => <option key={y} value={y}>Year {y}</option>)}</NativeSelect>
        </div>
      </div>
      <div className="grid gap-1.5"><Label htmlFor="bio">About you (optional)</Label><Textarea id="bio" name="bio" rows={3} maxLength={500} defaultValue={d.bio} /></div>
      <SubmitButton className="justify-self-start" pendingText="Saving…">Save profile</SubmitButton>
    </ActionForm>
  );
}
