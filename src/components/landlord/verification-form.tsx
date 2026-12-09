"use client";
import { useRef, useState } from "react";
import { FileCheck2, Loader2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { ActionForm, FieldError, FormMessage } from "@/components/forms/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { submitVerificationAction, deleteUnsubmittedDocumentAction } from "@/server/actions/verification";
import { DOCUMENT_TYPE_LABELS } from "@/lib/constants";

type Doc = { id: string; docType: keyof typeof DOCUMENT_TYPE_LABELS; fileName: string };

function DocUpload({ label, types, onUploaded }: { label: string; types: (keyof typeof DOCUMENT_TYPE_LABELS)[]; onUploaded: (d: Doc) => void }) {
  const [type, setType] = useState(types[0]!);
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  const upload = async (file?: File) => {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) return toast.error("File must be 4 MB or smaller");
    setBusy(true);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("docType", type);
    const res = await fetch("/api/uploads/document", { method: "POST", body: fd });
    const json = (await res.json().catch(() => ({}))) as { document?: Doc; error?: string };
    setBusy(false);
    if (ref.current) ref.current.value = "";
    if (!res.ok || !json.document) return toast.error(json.error ?? "Upload failed");
    onUploaded(json.document);
    toast.success("Document uploaded securely");
  };
  return (
    <div className="grid gap-2 rounded-xl border border-dashed p-4">
      <p className="text-sm font-semibold">{label}</p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <NativeSelect value={type} onChange={(e) => setType(e.target.value as typeof type)} aria-label="Document type" className="sm:w-72">
          {types.map((t) => <option key={t} value={t}>{DOCUMENT_TYPE_LABELS[t]}</option>)}
        </NativeSelect>
        <button type="button" disabled={busy} onClick={() => ref.current?.click()} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand-blue-50 px-4 text-sm font-semibold text-brand-blue">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />} {busy ? "Uploading…" : "Choose file"}
        </button>
      </div>
      <input ref={ref} type="file" accept="application/pdf,image/jpeg,image/png,image/webp" capture="environment" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
      <p className="text-xs text-muted-foreground">PDF or photo, max 4 MB. Stored privately — only BedSpaceZM administrators can view it.</p>
    </div>
  );
}

export function VerificationForm({ defaults, existingDocs }: { defaults: { fullName: string; phone: string }; existingDocs: Doc[] }) {
  const [docs, setDocs] = useState<Doc[]>(existingDocs);
  const remove = async (id: string) => {
    await deleteUnsubmittedDocumentAction(id);
    setDocs((d) => d.filter((x) => x.id !== id));
  };
  return (
    <ActionForm action={submitVerificationAction} className="grid gap-5 rounded-2xl border bg-white p-5 shadow-card sm:p-6">
      {(state) => (
        <>
          <FormMessage state={state} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5"><Label htmlFor="fullName">Full legal name (as on ID)</Label><Input id="fullName" name="fullName" defaultValue={defaults.fullName} required /><FieldError name="fullName" /></div>
            <div className="grid gap-1.5"><Label htmlFor="phone">Phone number</Label><Input id="phone" name="phone" type="tel" defaultValue={defaults.phone} required /><FieldError name="phone" /></div>
            <div className="grid gap-1.5"><Label htmlFor="idType">ID type</Label><NativeSelect id="idType" name="idType"><option value="nrc">NRC</option><option value="passport">Passport</option></NativeSelect></div>
            <div className="grid gap-1.5"><Label htmlFor="idNumber">ID number</Label><Input id="idNumber" name="idNumber" placeholder="123456/10/1" required /><FieldError name="idNumber" /></div>
          </div>
          <div className="grid gap-1.5"><Label htmlFor="propertyLocation">Property location(s)</Label><Textarea id="propertyLocation" name="propertyLocation" rows={2} required placeholder="e.g. Plot 123, Kalingalinga, Lusaka" /><FieldError name="propertyLocation" /></div>
          <DocUpload label="1. Identity document" types={["nrc", "passport"]} onUploaded={(d) => setDocs((x) => [...x, d])} />
          <DocUpload label="2. Proof of ownership or authority to rent" types={["title_deed", "lease_agreement", "authority_letter", "utility_bill"]} onUploaded={(d) => setDocs((x) => [...x, d])} />
          <DocUpload label="3. Additional supporting documents (optional)" types={["other", "utility_bill"]} onUploaded={(d) => setDocs((x) => [...x, d])} />
          {docs.length > 0 && (
            <ul className="grid gap-2">
              {docs.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-3 rounded-xl bg-surface px-3 py-2 text-sm">
                  <input type="hidden" name="documentIds" value={d.id} />
                  <span className="flex min-w-0 items-center gap-2"><FileCheck2 className="size-4 shrink-0 text-brand-green" /><span className="truncate">{DOCUMENT_TYPE_LABELS[d.docType]} — {d.fileName}</span></span>
                  <button type="button" onClick={() => remove(d.id)} className="text-destructive" aria-label="Remove document"><Trash2 className="size-4" /></button>
                </li>
              ))}
            </ul>
          )}
          <div className="grid gap-1.5"><Label htmlFor="notes">Notes for the reviewer (optional)</Label><Textarea id="notes" name="notes" rows={2} /></div>
          <p className="text-xs text-muted-foreground">By submitting you confirm the documents are genuine. Submitting documents does not automatically verify your account — an administrator reviews every application.</p>
          <SubmitButton size="lg" pendingText="Submitting…">Submit for verification</SubmitButton>
        </>
      )}
    </ActionForm>
  );
}
