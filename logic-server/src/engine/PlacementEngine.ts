import { SchedulerState } from "../models/SchedulerState";
import { ConstraintEngine } from "./ConstraintEngine";
import { SlotSelector } from "../Placement/SlotSelector";
import { SchedulerLogger } from "../services/SchedulerLogger";
import { LessonDemand } from "../types/LessonDemand";
import { SlotScoringEngine } from "../engine/SlotScoringEngine";

export class PlacementEngine {
  private slotSelector: SlotSelector;
  private constraints: ConstraintEngine;
  private scoring: SlotScoringEngine;

  constructor(
    private state: SchedulerState,
    private logger: SchedulerLogger
  ) {
    this.slotSelector = new SlotSelector(state);
    this.constraints = new ConstraintEngine(state);
    this.scoring = new SlotScoringEngine(state);
  }

  run(demands: LessonDemand[]) {
    this.logger.log("placement", `Placing ${demands.length} lesson demands`);

    demands.sort((a, b) => b.priority - a.priority);

    for (const demand of demands) {
      this.tryPlace(demand);
    }
  }

  private tryPlace(demand: LessonDemand) {
    let remaining = demand.remainingHours;
    let attempts = 0;

    const classItem = this.state.getClassById(demand.classId);
    const subject = this.state.getSubjectById(demand.subjectId);

    if (!classItem || !subject) return;

    while (remaining > 0 && attempts < 300) {
      attempts++;

      const slot = this.slotSelector.findBestSlot();
      if (!slot) {
        this.logger.log("placement", "No free slot found", "warn");
        continue;
      }
      const teachers = this.state.teachers.filter(t =>
        demand.teacherCandidates.includes(t.teacherID)
      );

      if (!teachers.length) continue;

      // 1. קודם סינון לפי Constraints
      const validTeachers = [];

      for (const t of teachers) {
        const result = this.constraints.canPlace(
          t,
          classItem,
          subject,
          slot.day,
          slot.hour
        );


        if (result.ok) {
          validTeachers.push(t);
        }
      }


      if (!validTeachers.length) continue;
      // 2. בחירת המורה עם Score הכי גבוה
      const best = validTeachers
        .map(t => ({
          teacher: t,
          score: this.scoring.evaluate({
            slot,
            teacherId: t.teacherID,
            classId: demand.classId
          })
        }))
        .sort((a, b) => b.score - a.score)[0];

      if (!best) continue;

      const teacher = best.teacher;

      const ok = this.constraints.canPlace(
        teacher,
        classItem,
        subject,
        slot.day,
        slot.hour
      );

      if (!ok.ok) {
        this.logger.rejected("DEMAND", ok.reason ?? "blocked");
        continue;
      }

      this.state.addAssignment({
        teacherId: teacher.teacherID,
        classId: demand.classId,
        subjectId: demand.subjectId,
        day: slot.day,
        hour: slot.hour,
      });

      this.state.decreaseTeacherHours(teacher.teacherID);

      remaining--;
    }
  }
}