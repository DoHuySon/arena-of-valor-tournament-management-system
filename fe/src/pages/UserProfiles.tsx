import AdminProfile from "../components/admin/AdminProfile";
import PageMeta from "../components/common/PageMeta";

export default function UserProfiles() {
  return (
    <>
      <PageMeta
        title="Arenium"
        description="Trang thông tin cá nhân của người dùng trong hệ thống giải đấu Arenium."
      />
      <AdminProfile />
    </>
  );
}
