import { Injectable } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { GasMixtures, OtuCalculator } from 'scuba-physics';
import { DiveResults } from './diveresults';
import { BoundEvent } from './models';
import { LanguageService } from './language.service';

/** Can be directly used as MDB's alert-<severity> class */
export type IssueSeverity = 'danger' | 'warning' | 'info';

export interface DiveIssue {
    severity: IssueSeverity;
    text: string;
    timeStamp?: number;
    depth?: number;
    lengthUnit?: string;
}

export interface IssueContext {
    lengthUnit: string;
    maxPpO2: number;
    maxDecoPpO2: number;
    minimumDuration: number;
    noDeco: number;
}

@Injectable({
    providedIn: 'root'
})
export class IssueTextService {
    constructor(
        private translateService: TranslateService,
        private languageService: LanguageService
    ) {}

    /** Returns localized dive issues ordered highest severity first. */
    public getIssues(dive: DiveResults, context: IssueContext): DiveIssue[] {
        const issues: DiveIssue[] = [];

        if (dive.calculated && dive.failed) {
            this.add(issues, 'danger', this.translate('diveIssues.calculationError'));
        }

        if (dive.diveInfoCalculated && dive.notEnoughTime) {
            this.add(
                issues,
                'danger',
                `${this.translate('diveIssues.notEnoughTimePrefix')} ` +
                `${this.num(context.minimumDuration)} ` +
                this.translate('diveIssues.notEnoughTimeSuffix')
            );
        }

        if (!dive.hasErrors) {
            if (dive.calculated && dive.notEnoughGas) {
                const text = dive.showMaxBottomTime
                    ? `${this.translate('diveIssues.notEnoughGasPrefix')} ` +
                      `${this.num(dive.maxTime)} ` +
                      this.translate('diveIssues.notEnoughGasSuffix')
                    : this.translate('diveIssues.notEnoughGasShort');

                this.add(issues, 'danger', text);
            }

            const events = [...dive.events].sort(
                (a, b) => b.severity - a.severity || a.timeStamp - b.timeStamp
            );

            for (const event of events) {
                this.addEventIssues(issues, event, context);
            }

            if (dive.diveInfoCalculated && dive.otuExceeded) {
                this.add(
                    issues,
                    'warning',
                    `${this.translate('diveIssues.otuExceededPrefix')} ` +
                    `(${this.num(dive.otu)}/${this.num(OtuCalculator.dailyLimit)} OTU)! ` +
                    this.translate('diveIssues.otuExceededSuffix')
                );
            }

            if (dive.diveInfoCalculated && dive.cnsExceeded) {
                this.add(
                    issues,
                    'warning',
                    `${this.translate('diveIssues.cnsExceededPrefix')} ` +
                    `(${this.num(dive.cnsWarningLevel)} %)! ` +
                    this.translate('diveIssues.cnsExceededSuffix')
                );
            }
        }

        return issues;
    }

    private addEventIssues(
        issues: DiveIssue[],
        event: BoundEvent,
        context: IssueContext
    ): void {
        if (event.isBrokenCeiling) {
            this.addEvent(
                issues, 'danger', this.translate('diveIssues.brokenCeiling'), event, context
            );
        }
        if (event.isLowPpO2) {
            this.addEvent(
                issues, 'danger', this.translate('diveIssues.lowPpo2'), event, context
            );
        }
        if (event.isHighPpO2) {
            this.addEvent(
                issues, 'danger', this.translate('diveIssues.highPpO2'), event, context
            );
        }
        if (event.isPpO2OutOfRange) {
            this.addEvent(
                issues,
                'danger',
                this.translate('diveIssues.loopPpO2OutOfRange', {
                    ppO2: this.num(event.ppO2, '1.2-2'),
                    min: this.num(GasMixtures.minPpO2, '1.2-2'),
                    max: this.num(context.maxPpO2, '1.1-2'),
                    maxDeco: this.num(context.maxDecoPpO2, '1.1-2')
                }),
                event,
                context
            );
        }
        if (event.isHighDescentSpeed) {
            this.addEvent(
                issues, 'warning', this.translate('diveIssues.highDescentSpeed'), event, context
            );
        }
        if (event.isHighAscentSpeed) {
            this.addEvent(
                issues, 'warning', this.translate('diveIssues.highAscentSpeed'), event, context
            );
        }
        if (event.isHighN2Switch) {
            this.addEvent(
                issues,
                'warning',
                this.translate('diveIssues.highN2Switch') + ' ' +
                    this.translate('diveIssues.highN2SwitchOverLimit', {
                        points: this.num(event.n2OverLimit, '1.0-1')
                    }),
                event,
                context
            );
        }
        if (event.isMndExceeded) {
            this.addEvent(
                issues, 'warning', this.translate('diveIssues.mndExceeded'), event, context
            );
        }
        if (event.isHighDensity) {
            this.addEvent(
                issues, 'warning', this.translate('diveIssues.highDensity'), event, context
            );
        }
        if (event.isMinDepth) {
            this.addEvent(
                issues,
                'warning',
                this.translate('diveIssues.minDepth'),
                event,
                context,
                false
            );
        }
        if (event.isMaxDepth) {
            this.addEvent(
                issues,
                'warning',
                this.translate('diveIssues.maxDepth'),
                event,
                context,
                false
            );
        }
        if (event.isMissingAirbreak) {
            this.addEvent(
                issues, 'warning', this.translate('diveIssues.missingAirbreak'), event, context
            );
        }
        if (event.isNoDeco) {
            this.addEvent(
                issues,
                'info',
                `${this.translate('diveIssues.noDecoPrefix')} ` +
                    `${this.num(context.noDeco)} ` +
                    this.translate('diveIssues.noDecoSuffix'),
                event,
                context
            );
        }
    }

    private add(
        issues: DiveIssue[],
        severity: IssueSeverity,
        text: string
    ): void {
        issues.push({ severity, text });
    }

    private addEvent(
        issues: DiveIssue[],
        severity: IssueSeverity,
        text: string,
        event: BoundEvent,
        context: IssueContext,
        includeTimeStamp = true
    ): void {
        issues.push({
            severity,
            text,
            timeStamp: includeTimeStamp ? event.timeStamp : undefined,
            depth: event.depth,
            lengthUnit: context.lengthUnit
        });
    }

    private translate(key: string, params?: object): string {
        return this.translateService.instant(key, params);
    }

    private num(value: number, digitsInfo = '1.0-0'): string {
        return this.languageService.formatNumber(value, digitsInfo);
    }
}
