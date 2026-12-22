import {
  BookingStatus,
  GenderFocus,
  SalonOperationalStatus,
  UserRole as PrismaUserRole,
  VerificationStatus,
} from '@prisma/client';

/**
 * Full in-memory relational mock of PrismaService for Phase 1 + Phase 2 HTTP integration tests.
 */
export function createInMemoryPrisma() {
  const users: any[] = [];
  const customerProfiles: any[] = [];
  const salons: any[] = [];
  const workingHours: any[] = [];
  const salonHolidays: any[] = [];
  const workerProfiles: any[] = [];
  const workerSchedules: any[] = [];
  const workerLeaves: any[] = [];
  const services: any[] = [];
  const workerServices: any[] = [];
  const bookings: any[] = [];
  const proposals:any[]=[];
  const reviews: any[] = [];
  const notifications: any[] = [];
  const favorites: any[] = [];
  const fcmTokens: any[] = [];
  const refreshTokens: any[] = [];
  const adminActivities: any[] = [];
  const hairstyles: any[] = [];
  const aiAnalyses: any[] = [];
  const aiStyleResults: any[] = [];
  const aiRecommendations: any[] = [];
  const aiChats: any[] = [];
  const aiChatMessages: any[] = [];
  const products: any[] = [];
  const cartItems: any[] = [];
  const productOrders: any[] = [];

  let seq = 1;
  const nextId = (prefix: string) => `${prefix}_${seq++}`;

  const matchesStr = (val: unknown, filter: any): boolean => {
    if (filter === undefined) return true;
    if (typeof filter === 'string') return val === filter;
    if (filter && typeof filter === 'object') {
      if (filter.contains !== undefined) {
        return String(val ?? '')
          .toLowerCase()
          .includes(String(filter.contains).toLowerCase());
      }
      if (filter.in !== undefined) return filter.in.includes(val);
      if (filter.not !== undefined) return val !== filter.not;
      if (filter.lte !== undefined && !(String(val) <= String(filter.lte))) return false;
      if (filter.gte !== undefined && !(String(val) >= String(filter.gte))) return false;
      if (filter.lt !== undefined && !(val instanceof Date ? val.getTime() < filter.lt.getTime() : String(val) < String(filter.lt))) return false;
      if (filter.gt !== undefined && !(val instanceof Date ? val.getTime() > filter.gt.getTime() : String(val) > String(filter.gt))) return false;
    }
    return true;
  };

  const hydrateWorker = (wp: any) => {
    if (!wp) return null;
    const u = users.find((item) => item.id === wp.userId);
    const s = salons.find((item) => item.id === wp.salonId);
    return {
      ...wp,
      user: u
        ? {
            id: u.id,
            name: u.name,
            email: u.email,
            phone: u.phone,
            profileImage: u.profileImage,
            isActive: u.isActive,
          }
        : null,
      salon: s ? hydrateSalonShallow(s) : null,
      schedules: workerSchedules.filter((sc) => sc.workerId === wp.id),
      leaves: workerLeaves.filter((lv) => lv.workerId === wp.id),
      services: workerServices
        .filter((ws) => ws.workerId === wp.id)
        .map((ws) => ({
          ...ws,
          service: services.find((sv) => sv.id === ws.serviceId) || null,
        })),
      _count: {
        bookings: bookings.filter((b) => b.workerId === wp.id).length,
      },
    };
  };

  const hydrateService = (sv: any) => {
    if (!sv) return null;
    const s = salons.find((item) => item.id === sv.salonId);
    return {
      ...sv,
      salon: s ? { id: s.id, ownerId: s.ownerId, name: s.name, city: s.city, averageRating: s.averageRating, bufferMinutes: s.bufferMinutes } : null,
      workers: workerServices
        .filter((ws) => ws.serviceId === sv.id)
        .map((ws) => ({
          ...ws,
          worker: hydrateWorker(workerProfiles.find((w) => w.id === ws.workerId)),
        })),
      _count: {
        bookings: bookings.filter((b) => b.serviceId === sv.id).length,
      },
    };
  };

  const hydrateSalonShallow = (s: any) => {
    if (!s) return null;
    const owner = users.find((u) => u.id === s.ownerId);
    return {
      ...s,
      owner: owner
        ? { id: owner.id, name: owner.name, email: owner.email, phone: owner.phone }
        : null,
      workingHours: workingHours.filter((wh) => wh.salonId === s.id),
      holidays: salonHolidays.filter((h) => h.salonId === s.id),
      _count: {
        workers: workerProfiles.filter((w) => w.salonId === s.id).length,
        services: services.filter((sv) => sv.salonId === s.id).length,
        bookings: bookings.filter((b) => b.salonId === s.id).length,
        reviews: reviews.filter((r) => r.salonId === s.id).length,
      },
    };
  };

  const hydrateSalon = (s: any) => {
    if (!s) return null;
    return {
      ...hydrateSalonShallow(s),
      services: services.filter((sv) => sv.salonId === s.id && sv.isActive).map(hydrateService),
      workers: workerProfiles.filter((w) => w.salonId === s.id).map(hydrateWorker),
    };
  };

  const hydrateUser = (u: any, select?: any) => {
    if (!u) return null;
    const cp = customerProfiles.find((c) => c.userId === u.id) || null;
    const wp = workerProfiles.find((w) => w.userId === u.id) || null;
    const full = {
      ...u,
      customerProfile: cp,
      workerProfile: wp ? hydrateWorker(wp) : null,
      ownedSalons: salons.filter((s) => s.ownerId === u.id),
    };
    if (select) {
      const out: any = {};
      for (const k of Object.keys(select)) {
        if (select[k]) out[k] = full[k];
      }
      return out;
    }
    return full;
  };

  const hydrateBooking = (b: any) => {
    if (!b) return null;
    const cust = users.find((u) => u.id === b.customerId);
    const sal = salons.find((s) => s.id === b.salonId);
    const wrk = workerProfiles.find((w) => w.id === b.workerId);
    const srv = services.find((sv) => sv.id === b.serviceId);
    const hs = b.hairstyleId ? hairstyles.find((h) => h.id === b.hairstyleId) : null;
    const rev = reviews.find((r) => r.bookingId === b.id) || null;
    return {
      ...b,
      customer: cust
        ? { id: cust.id, name: cust.name, email: cust.email, phone: cust.phone, profileImage: cust.profileImage }
        : null,
      salon: sal
        ? {
            id: sal.id,
            ownerId: sal.ownerId,
            name: sal.name,
            address: sal.address,
            city: sal.city,
            state: sal.state,
            phone: sal.phone,
            email: sal.email,
            coverImage: sal.coverImage,
            cancellationWindowMinutes: sal.cancellationWindowMinutes,
            cancellationPolicy: sal.cancellationPolicy,
          }
        : null,
      worker: wrk ? hydrateWorker(wrk) : null,
      service: srv || null,
      hairstyle: hs || null,
      review: rev,
    };
  };

  const filterBookings = (where: any = {}) =>
    bookings.filter((b) => {
      if (where.id && !matchesStr(b.id, where.id)) return false;
      if (where.customerId && b.customerId !== where.customerId) return false;
      if (where.salonId && b.salonId !== where.salonId) return false;
      if (where.workerId && !matchesStr(b.workerId, where.workerId)) return false;
      if (where.bookingDate && !matchesStr(b.bookingDate, where.bookingDate)) return false;
      if (where.status && !matchesStr(b.status, where.status)) return false;
      if (where.startTimeUtc && !matchesStr(b.startTimeUtc, where.startTimeUtc)) return false;
      if (where.endTimeUtc && !matchesStr(b.endTimeUtc, where.endTimeUtc)) return false;
      if (where.salon?.ownerId) {
        const s = salons.find((item) => item.id === b.salonId);
        if (!s || s.ownerId !== where.salon.ownerId) return false;
      }
      return true;
    });

  const client: any = {
    $connect: jest.fn().mockResolvedValue(undefined),
    $disconnect: jest.fn().mockResolvedValue(undefined),
    $queryRaw: jest.fn().mockRejectedValue(new Error('PostGIS not enabled in mock')),
    $transaction: async (arg: any) => {
      if (typeof arg === 'function') {
        return arg(client);
      }
      return Promise.all(arg);
    },
    user: {
      findUnique: async ({ where, select }: any) => {
        const u = users.find((item) =>
          where.id ? item.id === where.id : item.email === where.email,
        );
        return hydrateUser(u, select);
      },
      findMany: async ({ where, select }: any = {}) => {
        const list = users.filter((u) => {
          if (where?.role && u.role !== where.role) return false;
          if (where?.isActive !== undefined && u.isActive !== where.isActive) return false;
          return true;
        });
        return list.map((u) => hydrateUser(u, select));
      },
      count: async ({ where }: any = {}) =>
        users.filter((u) => (!where?.role ? true : u.role === where.role)).length,
      create: async ({ data, select }: any) => {
        const now = new Date();
        const user = {
          id: nextId('usr'),
          name: data.name,
          email: data.email,
          phone: data.phone ?? null,
          passwordHash: data.passwordHash,
          role: data.role ?? PrismaUserRole.CUSTOMER,
          profileImage: data.profileImage ?? null,
          isActive: data.isActive ?? true,
          createdAt: now,
          updatedAt: now,
        };
        users.push(user);
        if (data.customerProfile?.create) {
          customerProfiles.push({
            id: nextId('cp'),
            userId: user.id,
            address: null,
            city: null,
            state: null,
            postalCode: null,
            latitude: null,
            longitude: null,
            createdAt: now,
            updatedAt: now,
            ...data.customerProfile.create,
          });
        }
        return hydrateUser(user, select);
      },
      update: async ({ where, data, select }: any) => {
        const user = users.find((u) => u.id === where.id);
        Object.assign(user, data, { updatedAt: new Date() });
        return hydrateUser(user, select);
      },
      delete: async ({ where }: any) => {
        const idx = users.findIndex((u) => u.id === where.id);
        if (idx >= 0) users.splice(idx, 1);
        return { id: where.id };
      },
    },
    customerProfile: {
      upsert: async ({ where, create, update }: any) => {
        let cp = customerProfiles.find((c) => c.userId === where.userId);
        if (cp) {
          Object.assign(cp, update, { updatedAt: new Date() });
        } else {
          cp = {
            id: nextId('cp'),
            ...create,
            createdAt: new Date(),
            updatedAt: new Date(),
          };
          customerProfiles.push(cp);
        }
        return cp;
      },
    },
    salon: {
      create: async ({ data }: any) => {
        const now = new Date();
        const { workingHours: whInput, ...rest } = data;
        const salon = {
          id: nextId('sal'),
          genderFocus: GenderFocus.ALL,
          gallery: [],
          operationalStatus: SalonOperationalStatus.OPEN,
          manualClosureReason: null,
          slotIntervalMinutes: 15,
          bufferMinutes: 0,
          cancellationWindowMinutes: 120,
          cancellationPolicy: null,
          averageRating: 0,
          reviewCount: 0,
          ...rest,
          isActive: rest.isActive ?? true,
          createdAt: now,
          updatedAt: now,
        };
        salons.push(salon);
        if (whInput?.create) {
          for (const h of whInput.create) {
            workingHours.push({
              id: nextId('wh'),
              salonId: salon.id,
              breakStart: null,
              breakEnd: null,
              ...h,
            });
          }
        }
        return hydrateSalon(salon);
      },
      findMany: async ({ where }: any = {}) =>
        salons
          .filter((s) => {
            if (where?.ownerId && s.ownerId !== where.ownerId) return false;
            if (where?.verificationStatus && s.verificationStatus !== where.verificationStatus)
              return false;
            if (where?.isActive !== undefined && s.isActive !== where.isActive) return false;
            if (where?.city && !matchesStr(s.city, where.city)) return false;
            if (where?.category && s.category !== where.category) return false;
            if (where?.averageRating?.gte && s.averageRating < where.averageRating.gte) return false;
            if (where?.OR) {
              const matched = where.OR.some((clause: any) => {
                if (clause.name) return matchesStr(s.name, clause.name);
                if (clause.city) return matchesStr(s.city, clause.city);
                if (clause.address) return matchesStr(s.address, clause.address);
                if (clause.category) return matchesStr(s.category, clause.category);
                if (clause.genderFocus) return s.genderFocus === clause.genderFocus;
                return false;
              });
              if (!matched) return false;
            }
            return true;
          })
          .map(hydrateSalon),
      findUnique: async ({ where }: any) =>
        hydrateSalon(salons.find((s) => s.id === where.id)),
      count: async ({ where }: any = {}) =>
        salons.filter((s) => {
          if (where?.ownerId && s.ownerId !== where.ownerId) return false;
          if (where?.verificationStatus && s.verificationStatus !== where.verificationStatus)
            return false;
          return true;
        }).length,
      update: async ({ where, data }: any) => {
        const s = salons.find((item) => item.id === where.id);
        Object.assign(s, data, { updatedAt: new Date() });
        return hydrateSalon(s);
      },
    },
    salonWorkingHours: {
      upsert: async ({ where, create, update }: any) => {
        const key = where.salonId_dayOfWeek;
        let existing = workingHours.find(
          (w) => w.salonId === key.salonId && w.dayOfWeek === key.dayOfWeek,
        );
        if (existing) {
          Object.assign(existing, update);
        } else {
          existing = { id: nextId('wh'), ...create };
          workingHours.push(existing);
        }
        return existing;
      },
    },
    salonHoliday: {
      findMany: async ({ where }: any = {}) =>
        salonHolidays.filter((h) => (!where?.salonId || h.salonId === where.salonId)),
      findUnique: async ({ where }: any) => {
        const h = salonHolidays.find((item) => item.id === where.id);
        if (!h) return null;
        return { ...h, salon: salons.find((s) => s.id === h.salonId) };
      },
      upsert: async ({ where, create, update }: any) => {
        const key = where.salonId_date;
        let existing = salonHolidays.find(
          (h) => h.salonId === key.salonId && h.date === key.date,
        );
        if (existing) {
          Object.assign(existing, update);
        } else {
          existing = { id: nextId('hol'), createdAt: new Date(), ...create };
          salonHolidays.push(existing);
        }
        return existing;
      },
      delete: async ({ where }: any) => {
        const idx = salonHolidays.findIndex((h) => h.id === where.id);
        if (idx >= 0) salonHolidays.splice(idx, 1);
        return { id: where.id };
      },
    },
    workerProfile: {
      create: async ({ data }: any) => {
        const { schedules: schedInput, ...rest } = data;
        const wp = {
          id: nextId('wrk'),
          averageRating: 0,
          reviewCount: 0,
          ...rest,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        workerProfiles.push(wp);
        if (schedInput?.create) {
          for (const sc of schedInput.create) {
            workerSchedules.push({ id: nextId('ws'), workerId: wp.id, ...sc });
          }
        }
        return hydrateWorker(wp);
      },
      findUnique: async ({ where }: any) => {
        const wp = workerProfiles.find((item) =>
          where.id ? item.id === where.id : item.userId === where.userId,
        );
        return hydrateWorker(wp);
      },
      findMany: async ({ where }: any = {}) =>
        workerProfiles
          .filter((w) => {
            if (where?.salonId?.in && !where.salonId.in.includes(w.salonId)) return false;
            if (typeof where?.salonId === 'string' && w.salonId !== where.salonId) return false;
            if (where?.user?.isActive !== undefined) {
              const u = users.find((item) => item.id === w.userId);
              if (!u || u.isActive !== where.user.isActive) return false;
            }
            return true;
          })
          .map(hydrateWorker),
      count: async ({ where }: any = {}) =>
        workerProfiles.filter((w) => {
          if (where?.salonId?.in && !where.salonId.in.includes(w.salonId)) return false;
          if (typeof where?.salonId === 'string' && w.salonId !== where.salonId) return false;
          if (where?.id?.in && !where.id.in.includes(w.id)) return false;
          return true;
        }).length,
      update: async ({ where, data }: any) => {
        const wp = workerProfiles.find((item) => item.id === where.id);
        Object.assign(wp, data, { updatedAt: new Date() });
        return hydrateWorker(wp);
      },
    },
    workerSchedule: {
      findMany: async ({ where }: any = {}) =>
        workerSchedules.filter((s) => (!where?.workerId || s.workerId === where.workerId)),
      upsert: async ({ where, create, update }: any) => {
        const key = where.workerId_dayOfWeek;
        let existing = workerSchedules.find(
          (s) => s.workerId === key.workerId && s.dayOfWeek === key.dayOfWeek,
        );
        if (existing) {
          Object.assign(existing, update);
        } else {
          existing = { id: nextId('wsc'), ...create };
          workerSchedules.push(existing);
        }
        return existing;
      },
    },
    workerLeave: {
      findUnique: async ({ where }: any) =>
        workerLeaves.find((l) => l.id === where.id) || null,
      create: async ({ data }: any) => {
        const lv = { id: nextId('wlv'), createdAt: new Date(), ...data };
        workerLeaves.push(lv);
        return lv;
      },
      delete: async ({ where }: any) => {
        const idx = workerLeaves.findIndex((l) => l.id === where.id);
        if (idx >= 0) workerLeaves.splice(idx, 1);
        return { id: where.id };
      },
    },
    service: {
      create: async ({ data }: any) => {
        const { workers: wkInput, ...rest } = data;
        const sv = {
          id: nextId('srv'),
          isActive: true,
          genderFocus: GenderFocus.ALL,
          image: null,
          ...rest,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        services.push(sv);
        if (wkInput?.create) {
          for (const w of wkInput.create) {
            workerServices.push({ id: nextId('wsrv'), serviceId: sv.id, workerId: w.workerId });
          }
        }
        return hydrateService(sv);
      },
      findUnique: async ({ where }: any) =>
        hydrateService(services.find((s) => s.id === where.id)),
      findMany: async ({ where }: any = {}) =>
        services
          .filter((s) => {
            if (where?.salonId && s.salonId !== where.salonId) return false;
            if (where?.isActive !== undefined && s.isActive !== where.isActive) return false;
            return true;
          })
          .map(hydrateService),
      count: async ({ where }: any = {}) =>
        services.filter((s) => {
          if (where?.salonId && s.salonId !== where.salonId) return false;
          if (where?.id?.in && !where.id.in.includes(s.id)) return false;
          return true;
        }).length,
      update: async ({ where, data }: any) => {
        const sv = services.find((s) => s.id === where.id);
        Object.assign(sv, data, { updatedAt: new Date() });
        return hydrateService(sv);
      },
      delete: async ({ where }: any) => {
        const idx = services.findIndex((s) => s.id === where.id);
        if (idx >= 0) services.splice(idx, 1);
        return { id: where.id };
      },
    },
    workerService: {
      findMany: async ({ where }: any = {}) =>
        workerServices
          .filter((ws) => {
            if (where?.serviceId && ws.serviceId !== where.serviceId) return false;
            if (where?.workerId && ws.workerId !== where.workerId) return false;
            if (where?.worker?.salonId) {
              const wp = workerProfiles.find((w) => w.id === ws.workerId);
              if (!wp || wp.salonId !== where.worker.salonId) return false;
              const u = users.find((user) => user.id === wp.userId);
              if (where.worker.user?.isActive !== undefined && u?.isActive !== where.worker.user.isActive) {
                return false;
              }
            }
            return true;
          })
          .map((ws) => ({
            ...ws,
            worker: hydrateWorker(workerProfiles.find((w) => w.id === ws.workerId)),
          })),
      createMany: async ({ data }: any) => {
        for (const item of data) {
          workerServices.push({ id: nextId('wsrv'), ...item });
        }
        return { count: data.length };
      },
      deleteMany: async ({ where }: any) => {
        for (let i = workerServices.length - 1; i >= 0; i--) {
          if (
            (!where.serviceId || workerServices[i].serviceId === where.serviceId) &&
            (!where.workerId || workerServices[i].workerId === where.workerId)
          ) {
            workerServices.splice(i, 1);
          }
        }
        return { count: 1 };
      },
    },
    membershipUsage:{findUnique:async()=>null},
    loyaltyProgram:{findUnique:async()=>null},loyaltyTransaction:{findUnique:async()=>null},
    appointmentWaitlist:{count:async()=>0},
    appointmentReschedule:{
      create:async({data}:any)=>{const row={id:String(proposals.length+1),status:'PENDING',...data};proposals.push(row);return row},
      findFirst:async({where}:any)=>proposals.find(p=>p.id===where.id&&p.status===where.status&&bookings.some(b=>b.id===p.bookingId&&b.customerId===where.booking.customerId)),
      updateMany:async({where,data}:any)=>{const rows=proposals.filter(p=>Object.entries(where).every(([key,value])=>String(p[key])===String(value)));rows.forEach(p=>Object.assign(p,data));return {count:rows.length}},
    },
    queueEntry: {findFirst:async()=>null,findMany:async()=>[]},
    booking: {
      create: async ({ data }: any) => {
        const bk = {
          id: nextId('bkg'),
          rescheduleCount: 0,
          completedAt: null,
          rejectionReason: null,
          cancellationReason: null,
          notes: null,
          status: BookingStatus.PENDING,
          ...data,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        bookings.push(bk);
        return hydrateBooking(bk);
      },
      findFirst: async ({ where }: any) => {
        const found = filterBookings(where)[0];
        return found ? hydrateBooking(found) : null;
      },
      findUnique: async ({ where }: any) =>
        hydrateBooking(bookings.find((b) => b.id === where.id)),
      findMany: async ({ where }: any = {}) =>
        filterBookings(where).map(hydrateBooking),
      count: async ({ where }: any = {}) => filterBookings(where).length,
      update: async ({ where, data }: any) => {
        const bk = bookings.find((b) => b.id === where.id);
        const { rescheduleCount, ...rest } = data;
        Object.assign(bk, rest, { updatedAt: new Date() });
        if (rescheduleCount?.increment) {
          bk.rescheduleCount = (bk.rescheduleCount || 0) + rescheduleCount.increment;
        }
        return hydrateBooking(bk);
      },
    },
    review: {
      create: async ({ data }: any) => {
        const rv = { id: nextId('rev'), createdAt: new Date(), ...data };
        reviews.push(rv);
        const cust = users.find((u) => u.id === rv.customerId);
        const wrk = rv.workerId ? workerProfiles.find((w) => w.id === rv.workerId) : null;
        return {
          ...rv,
          customer: cust ? { id: cust.id, name: cust.name, profileImage: cust.profileImage } : null,
          worker: wrk ? hydrateWorker(wrk) : null,
        };
      },
      findMany: async ({ where }: any = {}) =>
        reviews
          .filter((r) => {
            if (where?.salonId && r.salonId !== where.salonId) return false;
            if (where?.workerId && r.workerId !== where.workerId) return false;
            return true;
          })
          .map((rv) => {
            const cust = users.find((u) => u.id === rv.customerId);
            const wrk = rv.workerId ? workerProfiles.find((w) => w.id === rv.workerId) : null;
            return {
              ...rv,
              customer: cust ? { id: cust.id, name: cust.name, profileImage: cust.profileImage } : null,
              worker: wrk ? hydrateWorker(wrk) : null,
            };
          }),
      count: async ({ where }: any = {}) =>
        reviews.filter((r) => (!where?.salonId || r.salonId === where.salonId)).length,
    },
    notification: {
      create: async ({ data }: any) => {
        const n = { id: nextId('ntf'), isRead: false, createdAt: new Date(), ...data };
        notifications.push(n);
        return n;
      },
      findUnique: async ({ where }: any) =>
        notifications.find((n) => n.id === where.id) || null,
      findMany: async ({ where }: any = {}) =>
        notifications
          .filter((n) => {
            if (where?.userId && n.userId !== where.userId) return false;
            if (where?.isRead !== undefined && n.isRead !== where.isRead) return false;
            return true;
          })
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
      count: async ({ where }: any = {}) =>
        notifications.filter((n) => {
          if (where?.userId && n.userId !== where.userId) return false;
          if (where?.isRead !== undefined && n.isRead !== where.isRead) return false;
          return true;
        }).length,
      update: async ({ where, data }: any) => {
        const n = notifications.find((item) => item.id === where.id);
        Object.assign(n, data);
        return n;
      },
      updateMany: async ({ where, data }: any) => {
        for (const n of notifications) {
          if ((!where.userId || n.userId === where.userId) && (where.isRead === undefined || n.isRead === where.isRead)) {
            Object.assign(n, data);
          }
        }
        return { count: 1 };
      },
    },
    favorite: {
      findUnique: async ({ where }: any) => {
        const key = where.userId_salonId;
        return favorites.find((f) => f.userId === key.userId && f.salonId === key.salonId) || null;
      },
      findMany: async ({ where }: any = {}) =>
        favorites
          .filter((f) => (!where?.userId || f.userId === where.userId))
          .map((f) => ({
            ...f,
            salon: hydrateSalon(salons.find((s) => s.id === f.salonId)),
          })),
      upsert: async ({ where, create }: any) => {
        const key = where.userId_salonId;
        let f = favorites.find((item) => item.userId === key.userId && item.salonId === key.salonId);
        if (!f) {
          f = { id: nextId('fav'), createdAt: new Date(), ...create };
          favorites.push(f);
        }
        return f;
      },
      deleteMany: async ({ where }: any) => {
        for (let i = favorites.length - 1; i >= 0; i--) {
          if (favorites[i].userId === where.userId && favorites[i].salonId === where.salonId) {
            favorites.splice(i, 1);
          }
        }
        return { count: 1 };
      },
    },
    fcmDeviceToken: {
      upsert: async ({ where, create, update }: any) => {
        let t = fcmTokens.find((item) => item.token === where.token);
        if (t) {
          Object.assign(t, update, { updatedAt: new Date() });
        } else {
          t = { id: nextId('fcm'), createdAt: new Date(), updatedAt: new Date(), ...create };
          fcmTokens.push(t);
        }
        return t;
      },
      findMany: async ({ where }: any = {}) =>
        fcmTokens.filter((t) => (!where?.userId || t.userId === where.userId)),
    },
    refreshToken: {
      create: async ({ data }: any) => {
        const rt = { id: nextId('rt'), revokedAt: null, ...data, createdAt: new Date() };
        refreshTokens.push(rt);
        return rt;
      },
      findUnique: async ({ where }: any) => {
        const rt = refreshTokens.find((item) => item.tokenHash === where.tokenHash);
        if (!rt) return null;
        return {
          ...rt,
          user: hydrateUser(users.find((u) => u.id === rt.userId)),
        };
      },
      update: async ({ where, data }: any) => {
        const rt = refreshTokens.find((item) => item.id === where.id);
        Object.assign(rt, data);
        return rt;
      },
      updateMany: async ({ where, data }: any) => {
        for (const rt of refreshTokens) {
          if (
                          (!where.id || rt.id === where.id) &&
(!where.tokenHash || rt.tokenHash === where.tokenHash) &&
            (!where.userId || rt.userId === where.userId) &&
            (where.revokedAt === null ? rt.revokedAt === null : true)
          ) {
            Object.assign(rt, data);
          }
        }
        return { count: 1 };
      },
    },
    adminActivity: {
      create: async ({ data }: any) => {
        const act = { id: nextId('act'), ...data, createdAt: new Date() };
        adminActivities.push(act);
        return act;
      },
      findMany: async () =>
        adminActivities.map((a) => ({
          ...a,
          admin: users.find((u) => u.id === a.adminId),
        })),
    },
    contactMessage: {
      create: async ({ data }: any) => ({
        id: nextId('msg'),
        ...data,
        createdAt: new Date(),
      }),
    },
    hairstyle: {
      upsert: async ({ where, create, update }: any) => {
        let hs = hairstyles.find((h) => h.slug === where.slug || h.name === where.name);
        if (hs) {
          Object.assign(hs, update, { updatedAt: new Date() });
        } else {
          hs = { id: nextId('hs'), isActive: true, createdAt: new Date(), updatedAt: new Date(), ...create };
          hairstyles.push(hs);
        }
        return hs;
      },
      findMany: async ({ where }: any = {}) =>
        hairstyles.filter((h) => {
          if (where?.isActive !== undefined && h.isActive !== where.isActive) return false;
          if (where?.category && h.category !== where.category) return false;
          if (where?.hairLength && h.hairLength !== where.hairLength) return false;
          if (where?.hairTexture && h.hairTexture !== where.hairTexture) return false;
          if (where?.hairType && h.hairType !== where.hairType) return false;
          if (where?.maintenance && h.maintenance !== where.maintenance) return false;
          if (where?.faceShapes?.has && !(h.faceShapes || []).includes(where.faceShapes.has)) return false;
          return true;
        }),
      findFirst: async ({ where }: any = {}) => {
        if (!where) return hairstyles[0] || null;
        if (where.OR) {
          for (const cond of where.OR) {
            const match = hairstyles.find(
              (h) => (cond.id && h.id === cond.id) || (cond.slug && h.slug === cond.slug),
            );
            if (match) return match;
          }
          return null;
        }
        if (where.name) {
          return hairstyles.find((h) => matchesStr(h.name, where.name)) || null;
        }
        return hairstyles[0] || null;
      },
    },
    aIAnalysis: {
      create: async ({ data }: any) => {
        const row = { id: nextId('aia'), correctedFaceShape: null, createdAt: new Date(), ...data };
        aiAnalyses.push(row);
        return row;
      },
      findUnique: async ({ where }: any) =>
        aiAnalyses.find((a) => a.id === where.id) || null,
      findMany: async ({ where }: any = {}) =>
        aiAnalyses
          .filter((a) => (!where?.userId || a.userId === where.userId))
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
      update: async ({ where, data }: any) => {
        const row = aiAnalyses.find((a) => a.id === where.id);
        Object.assign(row, data);
        return row;
      },
      delete: async ({ where }: any) => {
        const idx = aiAnalyses.findIndex((a) => a.id === where.id);
        if (idx >= 0) aiAnalyses.splice(idx, 1);
        return { deleted: true };
      },
    },
    aIStyleResult: {
      create: async ({ data }: any) => {
        const row = { id: nextId('aisr'), isFavorite: false, createdAt: new Date(), ...data };
        aiStyleResults.push(row);
        return {
          ...row,
          hairstyle: hairstyles.find((h) => h.id === row.hairstyleId) || null,
          analysis: row.analysisId ? aiAnalyses.find((a) => a.id === row.analysisId) || null : null,
        };
      },
      findUnique: async ({ where }: any) =>
        aiStyleResults.find((s) => s.id === where.id) || null,
      findMany: async ({ where }: any = {}) =>
        aiStyleResults
          .filter((s) => (!where?.userId || s.userId === where.userId))
          .map((s) => ({
            ...s,
            hairstyle: hairstyles.find((h) => h.id === s.hairstyleId) || null,
            analysis: s.analysisId ? aiAnalyses.find((a) => a.id === s.analysisId) || null : null,
          })),
      update: async ({ where, data }: any) => {
        const row = aiStyleResults.find((s) => s.id === where.id);
        Object.assign(row, data);
        return {
          ...row,
          hairstyle: hairstyles.find((h) => h.id === row.hairstyleId) || null,
        };
      },
      delete: async ({ where }: any) => {
        const idx = aiStyleResults.findIndex((s) => s.id === where.id);
        if (idx >= 0) aiStyleResults.splice(idx, 1);
        return { deleted: true };
      },
    },
    aIRecommendation: {
      create: async ({ data }: any) => {
        const row = { id: nextId('airec'), createdAt: new Date(), ...data };
        aiRecommendations.push(row);
        return row;
      },
    },
    aIChat: {
      create: async ({ data }: any) => {
        const row = { id: nextId('chat'), createdAt: new Date(), updatedAt: new Date(), ...data };
        aiChats.push(row);
        return { ...row, messages: [] };
      },
      findUnique: async ({ where }: any) => {
        const chat = aiChats.find((c) => c.id === where.id);
        if (!chat) return null;
        return {
          ...chat,
          messages: aiChatMessages
            .filter((m) => m.chatId === chat.id)
            .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime()),
        };
      },
      findMany: async ({ where }: any = {}) =>
        aiChats
          .filter((c) => (!where?.userId || c.userId === where.userId))
          .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()),
      update: async ({ where, data }: any) => {
        const chat = aiChats.find((c) => c.id === where.id);
        Object.assign(chat, data);
        return chat;
      },
      delete: async ({ where }: any) => {
        const idx = aiChats.findIndex((c) => c.id === where.id);
        if (idx >= 0) aiChats.splice(idx, 1);
        return { deleted: true };
      },
    },
    aIChatMessage: {
      create: async ({ data }: any) => {
        const m = { id: nextId('cmsg'), createdAt: new Date(), ...data };
        aiChatMessages.push(m);
        return m;
      },
    },
    inventoryTransaction:{create:async({data}:any)=>data},
    product: {
      findUniqueOrThrow:async(args:any)=>client.product.findUnique(args),
      updateMany:async({where,data}:any)=>{
        const p=products.find(item=>item.id===where.id&&item.salonId===where.salonId&&
          (where.isActive===undefined||item.isActive===where.isActive)&&item.stock>=where.stock.gte);
        if(!p)return {count:0};
        p.stock-=data.stock.decrement;
        return {count:1};
      },
      create: async ({ data }: any) => {
        const p = { id: nextId('prod'), isActive: true, rating: 4.7, reviewCount: 10, stock: 20, createdAt: new Date(), updatedAt: new Date(), ...data };
        products.push(p);
        return p;
      },
      createMany: async ({ data }: any) => {
        for (const item of data) {
          products.push({ id: nextId('prod'), isActive: true, rating: 4.7, reviewCount: 10, stock: 20, createdAt: new Date(), updatedAt: new Date(), ...item });
        }
        return { count: data.length };
      },
      count: async () => products.length,
      findUnique: async ({ where }: any) => {
        const p = products.find((item) => item.id === where.id);
        if (!p) return null;
        return {
          ...p,
          salon: p.salonId ? salons.find((s) => s.id === p.salonId) || null : null,
        };
      },
      findMany: async ({ where }: any = {}) =>
        products
          .filter((p) => {
            if (where?.isActive !== undefined && p.isActive !== where.isActive) return false;
            if (where?.category && p.category !== where.category) return false;
            return true;
          })
          .map((p) => ({
            ...p,
            salon: p.salonId ? salons.find((s) => s.id === p.salonId) || null : null,
          })),
      update: async ({ where, data }: any) => {
        const p = products.find((item) => item.id === where.id);
        if (data.stock?.decrement) {
          p.stock -= data.stock.decrement;
        } else {
          Object.assign(p, data);
        }
        return p;
      },
    },
    cartItem: {
      findMany: async ({ where }: any = {}) =>
        cartItems
          .filter((c) => (!where?.userId || c.userId === where.userId))
          .map((c) => ({
            ...c,
            product: products.find((p) => p.id === c.productId) || null,
          })),
      findUnique: async ({ where }: any) => {
        if (where.id) {
          const c = cartItems.find((i) => i.id === where.id);
          return c ? { ...c, product: products.find((p) => p.id === c.productId) } : null;
        }
        if (where.userId_productId) {
          return (
            cartItems.find(
              (i) =>
                i.userId === where.userId_productId.userId &&
                i.productId === where.userId_productId.productId,
            ) || null
          );
        }
        return null;
      },
      create: async ({ data }: any) => {
        const c = { id: nextId('cart'), createdAt: new Date(), updatedAt: new Date(), ...data };
        cartItems.push(c);
        return { ...c, product: products.find((p) => p.id === c.productId) || null };
      },
      update: async ({ where, data }: any) => {
        const c = cartItems.find((i) => i.id === where.id);
        Object.assign(c, data, { updatedAt: new Date() });
        return { ...c, product: products.find((p) => p.id === c.productId) || null };
      },
      delete: async ({ where }: any) => {
        const idx = cartItems.findIndex((i) => i.id === where.id);
        if (idx >= 0) cartItems.splice(idx, 1);
        return { deleted: true };
      },
      deleteMany: async ({ where }: any) => {
        let count=0;
        for (let i = cartItems.length - 1; i >= 0; i--) {
          if (Object.entries(where).every(([k,v])=>v===undefined||cartItems[i][k]===v)) {
            cartItems.splice(i, 1);
            count++;
          }
        }
        return { count };
      },
    },
    productOrder: {
      create: async ({ data }: any) => {
        const { items, ...rest } = data;
        const ord = {
          id: nextId('ord'),
          createdAt: new Date(),
          ...rest,
          items: (items?.create || []).map((it: any) => ({
            id: nextId('oitem'),
            ...it,
          })),
        };
        productOrders.push(ord);
        return ord;
      },
      findMany: async ({ where }: any = {}) =>
        productOrders.filter((o) => (!where?.userId || o.userId === where.userId)),
    },
  };

  return { client, users, salons, bookings, notifications, hairstyles, products };
}
