import { AuthGuard } from '@/components/auth/auth-guard';

const DEVELOPER_ROLES = ['developer'];

export default function DeveloperSectionLayout({ children }) {
  return <AuthGuard allowedRoles={DEVELOPER_ROLES}>{children}</AuthGuard>;
}
