import { PageHeader } from "@/components/common/page-header";
import { PropertyForm } from "@/components/landlord/property-form";
import { activeInstitutions, allAmenities } from "@/server/queries/properties";
import { createPropertyAction } from "@/server/actions/properties";
import { requireRole } from "@/server/session";

export default async function NewProperty() {
  await requireRole("landlord");
  const [insts, ams] = await Promise.all([activeInstitutions(), allAmenities()]);
  return (
    <>
      <PageHeader title="Add a property" description="Step 1 of 2: details. You'll add photos next." />
      <PropertyForm action={createPropertyAction} institutions={insts.map((i) => ({ id: i.id, label: i.shortName ? `${i.shortName} – ${i.name}` : i.name }))} amenities={ams} submitLabel="Save & add photos" />
    </>
  );
}
