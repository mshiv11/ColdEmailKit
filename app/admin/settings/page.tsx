import { DealsSettingsForm } from "~/app/admin/settings/_components/deals-settings-form"
import { withAdminPage } from "~/components/admin/auth-hoc"
import { Wrapper } from "~/components/admin/wrapper"
import { getDealsPageSettings } from "~/server/web/settings/queries"

const AdminSettingsPage = async () => {
  const { title, description } = await getDealsPageSettings()

  return (
    <Wrapper size="md">
      <DealsSettingsForm initialTitle={title} initialDescription={description} />
    </Wrapper>
  )
}

export default withAdminPage(AdminSettingsPage)
