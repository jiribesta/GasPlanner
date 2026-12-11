import { Injectable } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import _ from 'lodash';
import pdfMake from 'pdfmake/build/pdfmake';
import pdfFonts from 'pdfmake/build/vfs_fonts';
import pkg from '../../../../../package.json';
import { Salinity, OtuCalculator, GasMixtures } from 'scuba-physics';
import { DiveSchedule, DiveSchedules } from './dive.schedules';
import { StandardGradientsService } from './standard-gradients.service';
import { UnitConversion } from './UnitConversion';
import { DateFormats } from './formaters';
import { LanguageService } from './language.service';
import { DiveResults } from './diveresults';
import { BoundEvent, EventSeverity } from './models';
import { TextConstants } from './TextConstants';
import { StopsFilter } from './stopsFilter.service';
import { ViewSwitchService } from './viewSwitchService';
import { ClipboardService } from './clipboard.service';

@Injectable({
    providedIn: 'root',
})
export class ExportService {
    constructor(
        private clipboard: ClipboardService,
        private schedules: DiveSchedules,
        private gradients: StandardGradientsService,
        private translate: TranslateService,
        private language: LanguageService,
        private viewSwitch: ViewSwitchService,
        private units: UnitConversion,
        private stops: StopsFilter
    ) {}

    private get dive(): DiveSchedule {
        return this.schedules.selected;
    }

    private get salinity(): string {
        switch (this.schedules.selectedOptions.salinity) {
            case Salinity.salt:
                return this.translate.instant('salinity.salt');
            case Salinity.brackish:
                return this.translate.instant('salinity.brackish');
            default:
                return this.translate.instant('salinity.fresh');
        }
    }

    private get surfaceInterval(): string {
        return this.dive.surfaceInterval === Infinity
            ? this.translate.instant('surfaceInterval.firstDive')
            : DateFormats.formatShortTime(this.dive.surfaceInterval) + ' min';
    }

    private get cns(): string {
        if (this.dive.diveResult.cns >= 1000) {
            return this.translate.instant(TextConstants.cnsOverOneThousand);
        }

        return this.language.formatNumber(this.dive.diveResult.cns, '1.0-0') + '%';
    }

    private get tanksMetric(): [string[], string[][]] {
        return [[
            this.translate.instant('waypointsTable.gas'),
            `${this.translate.instant('tanksComplex.size')} [${this.units.volume}]`,
            `${this.translate.instant('tanksComplex.pressure')} [${this.units.pressure}]`,
            `${this.translate.instant('diveInfo.consumedTab')} [${this.units.pressure}]`,
            `${this.translate.instant('export.rockBottom')} [${this.units.pressure}]`
        ],
        this.schedules.selectedTanks.tanks.map(tank => [
                tank.name,
                this.language.formatNumber(tank.size, '1.0-0'),
                this.language.formatNumber(tank.startPressure, '1.0-0'),
                this.language.formatNumber(tank.consumed, '1.0-0'),
                this.language.formatNumber(tank.reserve, '1.0-0')
            ]
        )];
    }

    private get tanksImperial(): [string[], string[][]] {
        return [[
            this.translate.instant('waypointsTable.gas'),
            `${this.translate.instant('tanksComplex.size')} [${this.units.volume}]`,
            `${this.translate.instant('tanksComplex.pressure')} [${this.units.pressure}]`,
            `${this.translate.instant('diveInfo.consumedTab')} [${this.units.volume}]`,
            `${this.translate.instant('export.rockBottom')} [${this.units.volume}]`
        ],
        this.schedules.selectedTanks.tanks.map((tank, i) => [
                tank.name,
                this.language.formatNumber(tank.size, '1.0-0'),
                this.language.formatNumber(tank.startPressure, '1.0-0'),
                this.language.formatNumber(this.dive.diveResult.consumedGases[i].consumed, '1.0-0'),
                this.language.formatNumber(this.dive.diveResult.consumedGases[i].reserve, '1.0-0')
            ]
        )];
    }

    private get title(): string {
        return this.toUppercase(this.dive.title) + '\n';
    }

    private get options(): string {
        const options = this.schedules.selectedOptions;
        const gradient = this.gradients.labelFor(options.gfLow, options.gfHigh);

        return [
            `${this.translate.instant('salinity.label')} ${this.salinity}`,
            `${this.translate.instant('altitude.label')}: ${options.altitude} ${this.units.altitude}`,
            `${this.translate.instant('gradients.title')} ${this.translate.instant(gradient)}`,
            `${this.translate.instant('surfaceInterval.label')}: ${this.surfaceInterval}`,
        ].join('\n') + '\n';
    }

    private get tanks(): [string[], string[][], Alignment[]] {
        const [titles, contents] = this.viewSwitch.consumptionInLiters
            ? this.tanksImperial
            : this.tanksMetric;
        const alignments = [
            Alignment.left,
            Alignment.right,
            Alignment.right,
            Alignment.left,
            Alignment.left
        ];

        return [titles, contents, alignments];
    }

    private get tanksText(): string {
        const table = new TextExportTableBuilder(...this.tanks).build();
        return this.toUppercase(this.translate.instant('export.tanks')) + '\n' + table;
    }

    private get tanksPdf() {
        const table = new PdfExportTableBuilder(...this.tanks).build();
        return table;
    }

    private get plan(): [string[], string[][], Alignment[]] {
        const titles = [
            this.translate.instant('waypointsTable.gas'),
            `${this.translate.instant('waypointsTable.depth')} [${this.units.length}]`,
            `${this.translate.instant('waypointsTable.duration')} [min]`,
            `${this.translate.instant('waypointsTable.run')} [min]`
        ] as string[];
        const contents = this.stops.wayPoints.map(waypoint => [
            waypoint.gasName,
            this.language.formatNumber(waypoint.endDepth, '1.0-0'),
            DateFormats.formatDuration(waypoint.duration, this.stops.totalDuration, this.language.localeId),
            DateFormats.formatDuration(waypoint.endTime, this.stops.totalDuration, this.language.localeId)
        ]);
        const alignments = [
            Alignment.left,
            Alignment.right,
            Alignment.right,
            Alignment.right
        ];

        return [titles, contents, alignments];
    }

    private get planText(): string {
        const table = new TextExportTableBuilder(...this.plan).build();
        return this.toUppercase(this.translate.instant('export.plan')) + '\n' + table;
    }

    private get planPdf() {
        const table = new PdfExportTableBuilder(...this.plan).build();
        return table;
    }

    private get summary(): string {
        const result = this.dive.diveResult;
        const totalDuration = DateFormats.formatDuration(result.totalDuration, result.totalDuration, this.language.localeId);
        const timeToSurface = this.language.formatNumber(result.timeToSurface, '1.0-0');
        const noDecoTime = this.language.formatNumber(result.noDecoTime, '1.0-0');
        const otu = this.language.formatNumber(result.otu, '1.0-0');

        return this.toUppercase(this.translate.instant('export.summary')) + '\n' + [
            `${this.translate.instant('diveInfo.totalDiveTime')}: ${totalDuration} min`,
            `${this.translate.instant('diveInfo.timeToSurface')}: ${timeToSurface} min`,
            `${this.translate.instant('diveInfo.noDecoTime')}: ${noDecoTime} min`,
            `${this.translate.instant('diveInfo.cnsToxicity')}: ${this.cns}`,
            `${this.translate.instant('diveInfo.otuToxicity')}: ${otu}`,
        ].join('\n') + '\n';
    }

    private get issues(): string {
        const issues = new TextExportIssuesBuilder(
            this.dive.diveResult,
            {
                lengthUnit: this.units.length,
                maxPpO2: this.schedules.selectedOptions.maxPpO2,
                maxDecoPpO2: this.schedules.selectedOptions.maxDecoPpO2,
                minimumDuration: this.schedules.selectedDepths.planDuration + 1,
                noDeco: this.dive.diveResult.noDecoTime
            },
            this.translate,
            this.language
        ).build();

        return issues
            ? this.toUppercase(this.translate.instant('export.issues')) + '\n' + issues
            : '';
    }

    private get footer(): string {
        return [
            `${this.translate.instant('about.disclaimerText')}`,
            `GasPlanner ${pkg.version}`
        ].join('\n') + '\n';
    }

    public exportText(): void {
        const text = [
            `${this.title}`,
            `${this.options}`,
            `${this.tanksText}`,
            `${this.planText}`,
            `${this.summary}`,
            `${this.issues}`,
            `${this.footer}`
        ].join('\n');
        const exportMessage = this.translate.instant('export.textExportSuccess')

        this.clipboard.copy(text, exportMessage);
    }

    public exportPdf(): void {
        pdfMake.addVirtualFileSystem(pdfFonts);

        const docDefinition = {
            content: [
                `${this.title}`,
                `${this.options}`,
                this.tanksPdf,
                this.planPdf,
                `${this.summary}`,
                `${this.issues}`,
                `${this.footer}`
            ]
        } as any;

        pdfMake.createPdf(docDefinition).download(`${this.dive.title}.pdf`);
    }

    private toUppercase(str: string): string {
        return str.toLocaleUpperCase(this.language.localeId);
    }
}

interface DiveIssue {
    severity: EventSeverity;
    text: string;
    timeStamp?: number;
    depth?: number;
    lengthUnit?: string;
}

interface IssuesContext {
    lengthUnit: string;
    maxPpO2: number;
    maxDecoPpO2: number;
    minimumDuration: number;
    noDeco: number;
}

/** Extension of ExportService that handles the logic of constructing the issues bullet list */
class TextExportIssuesBuilder {
    private issues: DiveIssue[] = [];

    constructor(
        private dive: DiveResults,
        private context: IssuesContext,
        private translateService: TranslateService,
        private languageService: LanguageService
    ) {}

    /** Builds bullet list of dive issues ready for text export */
    public build(): string {
        this.issues = [];

        this.fillIssues();

        if (this.issues.length === 0) {
            return '';
        }

        return this.issues.map(issue =>
            `- ${this.issueToText(issue)}`
        )
        .join('\n') + '\n';
    }

    private fillIssues(): void {
        if (this.dive.calculated && this.dive.failed) {
            this.add(EventSeverity.error, this.translate('diveIssues.calculationError'));
        }

        if (this.dive.diveInfoCalculated && this.dive.notEnoughTime) {
            this.add(
                EventSeverity.error,
                `${this.translate('diveIssues.notEnoughTimePrefix')} ` +
                `${this.num(this.context.minimumDuration)} ` +
                this.translate('diveIssues.notEnoughTimeSuffix')
            );
        }

        if (!this.dive.hasErrors) {
            if (this.dive.calculated && this.dive.notEnoughGas) {
                const text = this.dive.showMaxBottomTime
                    ? `${this.translate('diveIssues.notEnoughGasPrefix')} ` +
                      `${this.num(this.dive.maxTime)} ` +
                      this.translate('diveIssues.notEnoughGasSuffix')
                    : this.translate('diveIssues.notEnoughGasShort');

                this.add(EventSeverity.error, text);
            }

            const events = [...this.dive.events].sort(
                (a, b) => b.severity - a.severity || a.timeStamp - b.timeStamp
            );

            for (const event of events) {
                this.addEventIssues(event);
            }

            if (this.dive.diveInfoCalculated && this.dive.otuExceeded) {
                this.add(
                    EventSeverity.warning,
                    `${this.translate('diveIssues.otuExceededPrefix')} ` +
                    `(${this.num(this.dive.otu)}/${this.num(OtuCalculator.dailyLimit)} OTU)! ` +
                    this.translate('diveIssues.otuExceededSuffix')
                );
            }

            if (this.dive.diveInfoCalculated && this.dive.cnsExceeded) {
                this.add(
                    EventSeverity.warning,
                    `${this.translate('diveIssues.cnsExceededPrefix')} ` +
                    `(${this.num(this.dive.cnsWarningLevel)} %)! ` +
                    this.translate('diveIssues.cnsExceededSuffix')
                );
            }
        }
    }

    private addEventIssues(event: BoundEvent): void {
        if (event.isBrokenCeiling) {
            this.addEvent(this.translate('diveIssues.brokenCeiling'), event);
        }
        if (event.isLowPpO2) {
            this.addEvent(this.translate('diveIssues.lowPpo2'), event);
        }
        if (event.isHighPpO2) {
            this.addEvent(this.translate('diveIssues.highPpO2'), event);
        }
        if (event.isPpO2OutOfRange) {
            this.addEvent(
                this.translate('diveIssues.loopPpO2OutOfRange', {
                    ppO2: this.num(event.ppO2, '1.2-2'),
                    min: this.num(GasMixtures.minPpO2, '1.2-2'),
                    max: this.num(this.context.maxPpO2, '1.1-2'),
                    maxDeco: this.num(this.context.maxDecoPpO2, '1.1-2')
                }),
                event
            );
        }
        if (event.isHighDescentSpeed) {
            this.addEvent(this.translate('diveIssues.highDescentSpeed'), event);
        }
        if (event.isHighAscentSpeed) {
            this.addEvent(this.translate('diveIssues.highAscentSpeed'), event);
        }
        if (event.isHighN2Switch) {
            this.addEvent(
                this.translate('diveIssues.highN2Switch') + ' ' +
                    this.translate('diveIssues.highN2SwitchOverLimit', {
                        points: this.num(event.n2OverLimit, '1.0-1')
                    }),
                event
            );
        }
        if (event.isMndExceeded) {
            this.addEvent(this.translate('diveIssues.mndExceeded'), event);
        }
        if (event.isHighDensity) {
            this.addEvent(this.translate('diveIssues.highDensity'), event);
        }
        if (event.isMinDepth) {
            this.addEvent(this.translate('diveIssues.minDepth'), event, false);
        }
        if (event.isMaxDepth) {
            this.addEvent(this.translate('diveIssues.maxDepth'), event, false);
        }
        if (event.isMissingAirbreak) {
            this.addEvent(this.translate('diveIssues.missingAirbreak'), event);
        }
        if (event.isNoDeco) {
            this.addEvent(
                `${this.translate('diveIssues.noDecoPrefix')} ` +
                    `${this.num(this.context.noDeco)} ` +
                    this.translate('diveIssues.noDecoSuffix'),
                event
            );
        }
    }

    private add(severity: EventSeverity, text: string): void {
        this.issues.push({ severity, text });
    }

    private addEvent(
        text: string,
        event: BoundEvent,
        includeTimeStamp = true
    ): void {
        this.issues.push({
            severity: event.severity,
            text,
            timeStamp: includeTimeStamp ? event.timeStamp : undefined,
            depth: event.depth,
            lengthUnit: this.context.lengthUnit
        });
    }

    private translate(key: string, params?: object): string {
        return this.translateService.instant(key, params);
    }

    private num(value: number, digitsInfo = '1.0-0'): string {
        return this.languageService.formatNumber(value, digitsInfo);
    }

    private issueToText(issue: DiveIssue): string {
        let metadata = '';

        if (issue.timeStamp !== undefined) {
            metadata += `${DateFormats.formatDuration(issue.timeStamp, issue.timeStamp, this.languageService.localeId)} min`;
        }

        if (issue.depth !== undefined) {
            if (issue.timeStamp !== undefined) {
                metadata += ', ';
            }

            metadata +=
                `${this.languageService.formatNumber(issue.depth, '1.0-0')} ${issue.lengthUnit}`;
        }

        if (issue.timeStamp !== undefined || issue.depth !== undefined) {
            metadata += ': '
        }

        return metadata + issue.text;
    }
}

enum Alignment {
    left = 'left',
    right = 'right'
}

const ROW_MARGIN = 2;

/** Extension of ExportService that handles the logic of constructing a formatted table */
class TextExportTableBuilder {
    private edges: number[][] = [];

    /** Make sure titles, alignments and all arrays inside rows have the same length */
    constructor(
        private readonly titles: string[],
        private readonly rows: string[][],
        private readonly alignments: Alignment[]
    ) {}

    private get allRows(): string[][] {
        return [this.titles, ...this.rows];
    }

    private get separator(): string {
        return '─'.repeat(this.edges.at(-1)![1] + ROW_MARGIN);
    }

    private get titlesRow(): string {
        return this.formatRow(this.titles);
    }

    private get formattedRows(): string {
        return this.rows.map(row =>
            this.formatRow(row)
        ).join('\n');
    }

    public build(): string {
        this.calculateEdges();

        return [
            this.separator,
            this.titlesRow,
            this.separator,
            this.formattedRows,
            this.separator
        ].join('\n') + '\n';
    }

    private calculateEdges(): void {
        this.resetEdges();

        let lastRightEdge = -ROW_MARGIN;
        let leftEdge: number;
        let rightEdge: number;

        for (const [i, column] of _.unzip(this.allRows).entries()) {
            leftEdge = lastRightEdge + ROW_MARGIN;
            rightEdge = leftEdge;

            for (const item of column) {
                rightEdge = Math.max(rightEdge, leftEdge + item.length);
            }

            this.edges[i][0] = leftEdge;
            this.edges[i][1] = rightEdge;
            lastRightEdge = rightEdge;
        }
    }

    private resetEdges(): void {
        this.edges = Array.from({ length: this.titles.length }, () => [0, 0]);
    }

    private formatRow(row: string[]): string {
        return row.map((item, i) =>
            this.formatItem(item, this.edges[i][1] - this.edges[i][0], this.alignments[i])
        ).join(' '.repeat(ROW_MARGIN)).trimEnd();
    }

    private formatItem(item: string, columnWidth: number, alignment: Alignment): string {
        const padding = ' '.repeat(columnWidth - item.length);

        return alignment === Alignment.left
            ? item + padding
            : padding + item;
    }
}

/** Extension of ExportService that handles the logic of constructing a pdfmake table */
class PdfExportTableBuilder {
    /** Make sure titles, alignments and all arrays inside rows have the same length */
    constructor(
        private readonly titles: string[],
        private readonly rows: string[][],
        private readonly alignments: Alignment[]
    ) {}

    private get titlesRow() {
        return this.titles.map((text, i) => ({
            text,
            bold: true,
            color: '#FFFFFF',
            fillColor: '#263746',
            alignment: this.alignments[i],
            margin: [5, 6, 5, 6]
        }));
    }

    private get dataRows() {
        return this.rows.map((row, rowIndex) =>
            row.map((text, i) => ({
                text,
                alignment: this.alignments[i],
                fillColor: rowIndex % 2 === 0 ? '#F2F5F7' : '#FFFFFF',
                margin: [5, 4, 5, 4]
            }))
        );
    }

    public build() {
        return {
            table: {
                headerRows: 1,
                widths: this.titles.map(() => '*'),
                body: [this.titlesRow, ...this.dataRows],
                dontBreakRows: true,
                keepWithHeaderRows: 1
            },
            layout: 'lightHorizontalLines'
        };
    }
}
