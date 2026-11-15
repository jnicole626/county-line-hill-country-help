import { VEHICLE_ORDER } from "@/components/home/ballpark-teaser";
import {
  HAUL_LOAD_ORDER,
  LIMITS,
  OPTION_LABELS,
  RATES,
  engineJobsFor,
  formatMoney,
  propertiesFor,
  formatAcres,
  formatHours,
  type CleanoutAddOn,
  type CleanoutScope,
  type EngineJob,
  type JobScope,
} from "@/lib/pricing";

import { ChipGroup, FieldLabel, RangeField, Segmented, ToggleChip } from "./controls";

const opts = <T extends string>(labels: Record<T, string>, only?: T[]) =>
  (only ?? (Object.keys(labels) as T[])).map((value) => ({ value, label: labels[value] }));

const ENGINE_JOB_SHORT: Record<EngineJob, string> = { "tune-up": "Tune-up", sharpen: "Sharpen", repair: "Repair" };

export function ScopeControls({ scope, onChange }: { scope: JobScope; onChange: (s: JobScope) => void }) {
  switch (scope.service) {
    case "lawn":
      return (
        <Layout
          left={
            <RangeField
              title="Yard Size"
              display={formatAcres(scope.acres)}
              {...LIMITS.acres}
              value={scope.acres}
              onChange={(acres) => onChange({ ...scope, acres })}
              minLabel="¼ acre"
              maxLabel="5+ acres"
            />
          }
          right={
            <>
              <div>
                <FieldLabel>Frequency</FieldLabel>
                <Segmented
                  label="Frequency"
                  value={scope.frequency}
                  options={opts(OPTION_LABELS.frequency)}
                  onChange={(frequency) => onChange({ ...scope, frequency })}
                />
              </div>
              <div>
                <FieldLabel>Equipment</FieldLabel>
                <ChipGroup
                  label="Equipment"
                  value={scope.equipment}
                  options={opts(OPTION_LABELS.lawnEquipment)}
                  onChange={(equipment) => onChange({ ...scope, equipment })}
                />
              </div>
            </>
          }
        />
      );
    case "engine": {
      const jobs = engineJobsFor(scope.equipment);
      return (
        <Layout
          left={
            <div>
              <h2 className="mb-4 font-display text-lg text-forest">Equipment</h2>
              <ChipGroup
                label="Equipment"
                value={scope.equipment}
                options={opts(OPTION_LABELS.engineEquipment)}
                onChange={(equipment) =>
                  onChange({ ...scope, equipment, job: engineJobsFor(equipment).includes(scope.job) ? scope.job : "tune-up" })
                }
              />
              {scope.job === "repair" && (
                <div className="mt-6">
                  <RangeField
                    title="Shop Time"
                    display={formatHours(scope.hours)}
                    {...LIMITS.engineHours}
                    value={scope.hours}
                    onChange={(hours) => onChange({ ...scope, hours })}
                    minLabel="1 hr"
                    maxLabel="6 hr"
                  />
                </div>
              )}
            </div>
          }
          right={
            <>
              <div>
                <FieldLabel>Service</FieldLabel>
                <Segmented
                  label="Service"
                  value={scope.job}
                  options={opts(ENGINE_JOB_SHORT, jobs)}
                  onChange={(job) => onChange({ ...scope, job })}
                />
              </div>
              <div>
                <FieldLabel>Extras</FieldLabel>
                <ToggleChip label="Pickup & drop-off" checked={scope.pickup} onChange={(pickup) => onChange({ ...scope, pickup })} />
              </div>
            </>
          }
        />
      );
    }
    case "handyman":
      return (
        <Layout
          left={
            <RangeField
              title="Job Hours"
              display={formatHours(scope.hours)}
              {...LIMITS.handymanHours}
              value={scope.hours}
              onChange={(hours) => onChange({ ...scope, hours })}
              minLabel="1 hr"
              maxLabel="8 hr"
            />
          }
          right={
            <>
              <div>
                <FieldLabel>Type of job</FieldLabel>
                <ChipGroup
                  label="Type of job"
                  value={scope.task}
                  options={opts(OPTION_LABELS.handymanTask)}
                  onChange={(task) => onChange({ ...scope, task })}
                />
              </div>
              <div>
                <FieldLabel>Extras</FieldLabel>
                <ToggleChip label="Materials pickup run" checked={scope.materialsRun} onChange={(materialsRun) => onChange({ ...scope, materialsRun })} />
              </div>
              <p className="text-xs text-char/60">Non-electrical only — no wiring, outlets or light hookups.</p>
            </>
          }
        />
      );
    case "detailing": {
      const index = Math.max(0, VEHICLE_ORDER.indexOf(scope.vehicle));
      return (
        <Layout
          left={
            <RangeField
              title="Vehicle Size"
              display={OPTION_LABELS.detailVehicle[scope.vehicle]}
              min={0}
              max={3}
              step={1}
              value={index}
              onChange={(i) => onChange({ ...scope, vehicle: VEHICLE_ORDER[i] ?? "truck" })}
              minLabel="ATV / UTV"
              maxLabel="Farm equipment"
            />
          }
          right={
            <>
              <div>
                <FieldLabel>Package</FieldLabel>
                <Segmented
                  label="Package"
                  value={scope.pkg}
                  options={opts({ exterior: "Exterior", interior: "Interior", full: "Full detail" })}
                  onChange={(pkg) => onChange({ ...scope, pkg })}
                />
              </div>
              <div>
                <FieldLabel>Extras</FieldLabel>
                <ToggleChip label="Heavy mud / pet hair" checked={scope.heavySoil} onChange={(heavySoil) => onChange({ ...scope, heavySoil })} />
              </div>
            </>
          }
        />
      );
    }
    case "moving":
      return (
        <Layout
          left={
            <RangeField
              title="Crew Hours"
              display={formatHours(scope.hours)}
              {...LIMITS.movingHours}
              value={scope.hours}
              onChange={(hours) => onChange({ ...scope, hours })}
              minLabel="1 hr"
              maxLabel="8 hr"
            />
          }
          right={
            <>
              <div>
                <FieldLabel>Distance</FieldLabel>
                <Segmented
                  label="Distance"
                  value={scope.distance}
                  options={opts(OPTION_LABELS.haulDistance)}
                  onChange={(distance) => onChange({ ...scope, distance })}
                />
              </div>
              <div>
                <FieldLabel>Extras</FieldLabel>
                <div className="flex flex-wrap gap-2">
                  <ToggleChip label="Truck & trailer" checked={scope.trailer} onChange={(trailer) => onChange({ ...scope, trailer })} />
                  <ToggleChip label="Stairs / tight access" checked={scope.stairs} onChange={(stairs) => onChange({ ...scope, stairs })} />
                </div>
              </div>
            </>
          }
        />
      );
    case "cleanout":
      return <CleanoutControls scope={scope} onChange={onChange} />;
  }
}

const HAUL_ADD_ONS: CleanoutAddOn[] = ["garage", "travel"];

function CleanoutControls({ scope, onChange }: { scope: CleanoutScope; onChange: (s: JobScope) => void }) {
  const loadIndex = Math.max(0, HAUL_LOAD_ORDER.indexOf(scope.load));
  const properties = propertiesFor(scope.job);
  const addOnChoices = scope.job === "haul" ? HAUL_ADD_ONS : (Object.keys(OPTION_LABELS.cleanoutAddOn) as CleanoutAddOn[]);
  const toggleAddOn = (a: CleanoutAddOn, on: boolean) =>
    onChange({ ...scope, addOns: on ? [...scope.addOns, a] : scope.addOns.filter((x) => x !== a) });

  return (
    <Layout
      left={
        <div className="space-y-6">
          <div>
            <h2 className="mb-3 font-display text-lg text-forest">Type of job</h2>
            <Segmented
              label="Type of job"
              value={scope.job}
              options={opts(OPTION_LABELS.cleanoutJob)}
              onChange={(job) =>
                onChange({
                  ...scope,
                  job,
                  property: propertiesFor(job).includes(scope.property) ? scope.property : "2br",
                  addOns: job === "haul" ? scope.addOns.filter((a) => HAUL_ADD_ONS.includes(a)) : scope.addOns,
                })
              }
            />
          </div>
          {scope.job === "haul" ? (
            <>
              <RangeField
                title="Load Size"
                display={`${OPTION_LABELS.haulLoad[scope.load]} · ${formatMoney(RATES.haulLoad[scope.load])}`}
                min={0}
                max={HAUL_LOAD_ORDER.length - 1}
                step={1}
                value={loadIndex}
                onChange={(i) => onChange({ ...scope, load: HAUL_LOAD_ORDER[i] ?? "half" })}
                minLabel="Pickup"
                maxLabel="Full trailer"
              />
              <RangeField
                title="Loads"
                display={`${scope.loads} ${scope.loads === 1 ? "load" : "loads"}`}
                {...LIMITS.haulLoads}
                value={scope.loads}
                onChange={(loads) => onChange({ ...scope, loads })}
                minLabel="1"
                maxLabel="5"
              />
            </>
          ) : (
            <div>
              <FieldLabel>Property size</FieldLabel>
              <ChipGroup
                label="Property size"
                value={scope.property}
                options={opts(OPTION_LABELS.cleanoutProperty, properties)}
                onChange={(property) => onChange({ ...scope, property })}
              />
            </div>
          )}
        </div>
      }
      right={
        <>
          {scope.job === "package" && (
            <div>
              <FieldLabel>How full is it?</FieldLabel>
              <Segmented
                label="How full is it?"
                value={scope.condition}
                options={opts(OPTION_LABELS.condition)}
                onChange={(condition) => onChange({ ...scope, condition })}
              />
            </div>
          )}
          <div>
            <FieldLabel>Add-ons · quoted separately</FieldLabel>
            <div className="flex flex-wrap gap-2">
              {addOnChoices.map((a) => (
                <ToggleChip
                  key={a}
                  label={OPTION_LABELS.cleanoutAddOn[a]}
                  checked={scope.addOns.includes(a)}
                  onChange={(on) => toggleAddOn(a, on)}
                />
              ))}
            </div>
          </div>
          <p className="text-xs text-char/60">
            {scope.job === "haul"
              ? "Priced per load. Dump fees are extra, at cost + handling."
              : scope.job === "clean"
                ? "Cleaning only means the place is already emptied out."
                : "We haul everything out, then clean. Heavy jobs get a walkthrough first."}
          </p>
        </>
      }
    />
  );
}

function Layout({ left, right }: { left: React.ReactNode; right: React.ReactNode }) {
  return (
    <section id="scope" className="grid scroll-mt-6 gap-8 rounded-card border border-tan bg-surface p-5 md:grid-cols-2 md:p-6 lg:grid-cols-1 xl:grid-cols-2">
      <div>{left}</div>
      <div className="space-y-4">{right}</div>
    </section>
  );
}

/** Short human summary of the job for the confirmation screen. */
export function describeScope(scope: JobScope): string[] {
  switch (scope.service) {
    case "lawn":
      return [formatAcres(scope.acres), OPTION_LABELS.frequency[scope.frequency], OPTION_LABELS.lawnEquipment[scope.equipment]];
    case "engine":
      return [
        OPTION_LABELS.engineEquipment[scope.equipment],
        OPTION_LABELS.engineJob[scope.job],
        ...(scope.job === "repair" ? [`about ${formatHours(scope.hours)} shop time`] : []),
        ...(scope.pickup ? ["Pickup & drop-off"] : []),
      ];
    case "handyman":
      return [
        OPTION_LABELS.handymanTask[scope.task],
        `about ${formatHours(scope.hours)}`,
        ...(scope.materialsRun ? ["Materials pickup run"] : []),
      ];
    case "detailing":
      return [
        OPTION_LABELS.detailPackage[scope.pkg],
        OPTION_LABELS.detailVehicle[scope.vehicle],
        ...(scope.heavySoil ? ["Heavy mud / pet hair"] : []),
      ];
    case "moving":
      return [
        `about ${formatHours(scope.hours)} crew time`,
        OPTION_LABELS.haulDistance[scope.distance],
        ...(scope.trailer ? ["Truck & trailer"] : []),
        ...(scope.stairs ? ["Stairs / tight access"] : []),
      ];
    case "cleanout":
      return [
        OPTION_LABELS.cleanoutJob[scope.job],
        ...(scope.job === "haul"
          ? [`${scope.loads} × ${OPTION_LABELS.haulLoad[scope.load]}`]
          : [OPTION_LABELS.cleanoutProperty[scope.property]]),
        ...(scope.job === "package" ? [`${OPTION_LABELS.condition[scope.condition]} load`] : []),
        ...scope.addOns.map((a) => `${OPTION_LABELS.cleanoutAddOn[a]} (quoted separately)`),
      ];
  }
}
