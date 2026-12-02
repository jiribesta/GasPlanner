import { Component } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import {
    faExclamationCircle, faExclamationTriangle, faInfoCircle
} from '@fortawesome/free-solid-svg-icons';
import { UnitConversion } from '../../shared/UnitConversion';
import { DiveSchedules } from '../../shared/dive.schedules';
import { DiveResults } from '../../shared/diveresults';
import { IssueTextService, IssueSeverity } from '../../shared/issue-text.service';
import { LocaleNumberPipe } from '../../pipes/locale-number.pipe';
import { DurationPipe } from '../../pipes/duration.pipe';

@Component({
    selector: 'app-dive-issues',
    templateUrl: './dive-issues.component.html',
    styleUrls: ['./dive-issues.component.scss'],
    imports: [FaIconComponent, LocaleNumberPipe, DurationPipe]
})
export class DiveIssuesComponent {
    protected exclamation = faExclamationCircle;
    protected warning = faExclamationTriangle;
    protected info = faInfoCircle;

    constructor(
        protected units: UnitConversion,
        private schedules: DiveSchedules,
        private issuesService: IssueTextService
    ) {}

    protected get dive(): DiveResults {
        return this.schedules.selectedResult;
    }

    protected get issues() {
        return this.issuesService.getIssues(this.dive, {
            lengthUnit: this.units.length,
            maxPpO2: this.schedules.selectedOptions.maxPpO2,
            maxDecoPpO2: this.schedules.selectedOptions.maxDecoPpO2,
            minimumDuration: this.schedules.selectedDepths.planDuration + 1,
            noDeco: this.dive.noDecoTime
        });
    }

    protected iconFor(severity: IssueSeverity) {
        switch (severity) {
            case 'danger': return this.exclamation;
            case 'warning': return this.warning;
            case 'info': return this.info;
        }
    }
}
