import { boot } from "./boot";
export const ipBlocked = async (_ip: string) => !!(await boot()).blocked;
