export const CONFIG = Object.freeze({
  targetUtilization: 0.7, minInstances: 1, scaleUpDelayHours: 1,
  hoursPerDay: 24, daysPerMonth: 30, reservedDiscount: 0.4,
  storagePerGB: 2, transferPerGB: 5, saasPerUser: 150,
  vms: Object.freeze({
    small: Object.freeze({ name:"Small", vcpu:2, ram:4, capacity:100, rate:4 }),
    medium: Object.freeze({ name:"Medium", vcpu:4, ram:8, capacity:200, rate:8 }),
    large: Object.freeze({ name:"Large", vcpu:8, ram:16, capacity:400, rate:16 })
  }),
  paas: Object.freeze({ capacity:150, rate:6 }),
  onPrem: Object.freeze({ capacity:400, purchase:240000, months:36, upkeep:3000 })
});
