/**
 * Car name and photo for account lists (Phase 8). Uses the car the API embedded (`vehicle`) or an explicit `label`;
 * otherwise loads it once through the existing public car endpoint (GET /public/vehicles/:id) with TanStack Query,
 * cached and shared by every card that shows the same car. "Vehicle #N" is only the last fallback when the car
 * truly cannot be loaded.
 */
import { useQuery } from '@tanstack/react-query';
import { getVehicleDetail } from '../../api/publicApi';
import { CarImage, Skeleton, cx } from '../../ui/kit';

export function useVehicleSummary(vehicleId, vehicle, label) {
  const need = !vehicle && Boolean(vehicleId);
  const query = useQuery({
    queryKey: ['vehicle-summary', String(vehicleId)],
    queryFn: async () => (await getVehicleDetail(vehicleId)).data,
    enabled: need,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
  const v = vehicle || query.data;
  const name = v ? `${v.year} ${v.make} ${v.model}` : (label || `Vehicle #${vehicleId}`);
  return { vehicle: v, name, image: v?.main_image_url, loading: need && query.isPending && !label };
}

export function VehicleName({ vehicleId, vehicle, label, className = '' }) {
  const { name, loading } = useVehicleSummary(vehicleId, vehicle, label);
  if (loading) return <Skeleton className={cx('inline-block h-4 w-40 align-middle', className)} />;
  return <span className={className}>{name}</span>;
}

export function VehicleThumb({ vehicleId, vehicle, className = '' }) {
  const { image, name, loading } = useVehicleSummary(vehicleId, vehicle);
  if (loading) return <Skeleton className={cx('aspect-[4/3] w-24 shrink-0 rounded-ae-sm', className)} />;
  return (
    <CarImage src={image} alt={name} width={240} widths={[240, 480]} sizes="96px" markHeight={28}
      className={cx('aspect-[4/3] w-24 shrink-0 rounded-ae-sm', className)} />
  );
}
