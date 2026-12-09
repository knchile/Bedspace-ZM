import { PageHeader } from "@/components/common/page-header";
import { saveInstitutionAction } from "@/server/actions/admin";
import { InstitutionForm } from "../institution-form";

export default function NewInstitution() {
  return (
    <>
      <PageHeader title="Add institution" />
      <InstitutionForm action={saveInstitutionAction.bind(null, null)} />
    </>
  );
}
