import { requireAdmin, loadAdminData, carStatuses, carStats } from '@/lib/admin';
import { dbEnabled } from '@/lib/db';
import { cloudinaryEnabled } from '@/lib/cloudinary';
import { PageHead } from '@/components/admin/ui';
import CarAdmin from '@/components/CarAdmin';

export const metadata = { title: 'Vehicles' };

export default async function VehiclesPage({ searchParams }) {
  await requireAdmin();
  const sp = await searchParams;
  const { cars, bookings, today } = await loadAdminData();
  return (
    <>
      <PageHead title="Vehicle Management" sub="Add, edit and manage your rental vehicles. Changes show on the website straight away." />
      {(!dbEnabled || !cloudinaryEnabled) && (
        <div className="adm-alert">
          <b>Setup needed</b>
          <span>
            {!dbEnabled && 'The database is not connected (MONGODB_URI), so changes cannot be saved. '}
            {!cloudinaryEnabled && 'Photo storage is not connected (CLOUDINARY_*), so photo uploads are off.'}
          </span>
        </div>
      )}
      <CarAdmin initialCars={cars} canSave={dbEnabled} canUpload={cloudinaryEnabled} statuses={carStatuses(cars, bookings, today)} carStats={carStats(cars, bookings, today)} startNew={sp.new === '1'} />
    </>
  );
}
