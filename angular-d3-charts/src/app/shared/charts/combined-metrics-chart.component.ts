import {
  AfterViewInit,
  Component,
  ElementRef,
  HostListener,
  Input,
  OnChanges,
  SimpleChanges,
  ViewChild,
} from '@angular/core';
import * as d3 from 'd3';

export interface CombinedPoint {
  time: Date;
  temperature: number; // °C
  humidity: number; // %
  precipitation: number; // mm
  wind_speed: number; // km/h
}

interface Series {
  key: keyof Omit<CombinedPoint, 'time'>;
  label: string;
  color: string;
  unit: string;
}

@Component({
  selector: 'app-combined-metrics-chart',
  standalone: true,
  template: `
    <div class="card">
      <div class="head">
        <div class="title">
          <h3>{{ title }}</h3>
          @if (info) { <p class="subtitle">{{ info }}</p> }
        </div>
        <div class="controls">
          <button class="reset-btn" type="button" (click)="reset()" title="Reset zoom">↺</button>
        </div>
      </div>

      <div class="legend">
        @for (s of series; track s.key) {
          <span class="lg-item">
            <i [style.background]="s.color"></i>{{ s.label }}
            <em>({{ s.unit }})</em>
          </span>
        }
        <span class="legend-note">values normalized 0–100% · hover shows real values</span>
      </div>

      <div #host class="host"></div>

      <div class="tooltip" [class.visible]="tipVisible">
        <div class="t-time">{{ tipTime }}</div>
        @for (s of series; track s.key) {
          <div class="t-row">
            <i [style.background]="s.color"></i>
            <span class="lbl">{{ s.label }}</span>
            <span class="val">{{ tipValues[s.key] }} {{ s.unit }}</span>
          </div>
        }
      </div>
      <p class="hint">💡 scroll / pinch to zoom · drag to pan · ↺ resets</p>
    </div>
  `,
  styleUrls: ['./chart.shared.scss'],
  styles: [
    `
      .legend {
        display: flex;
        flex-wrap: wrap;
        gap: 14px;
        margin-bottom: 8px;
        align-items: center;

        .lg-item {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 0.8rem;
          color: var(--text);

          i {
            width: 12px;
            height: 12px;
            border-radius: 3px;
            display: inline-block;
          }

          em {
            color: var(--text-muted);
            font-style: normal;
            font-size: 0.74rem;
          }
        }
      }

      .legend-note {
        font-size: 0.74rem;
        color: var(--text-muted);
        font-style: italic;
        margin-left: auto;
      }

      .tooltip {
        margin-top: 10px;
        background: var(--bg-elev);
        border: 1px solid var(--border);
        border-radius: 8px;
        padding: 10px 12px;
        font-size: 0.85rem;
        color: var(--text);
        opacity: 0;
        transition: opacity 0.15s ease;

        &.visible {
          opacity: 1;
        }

        .t-time {
          font-weight: 600;
          color: var(--text-strong);
          margin-bottom: 6px;
          font-size: 0.82rem;
        }

        .t-row {
          display: grid;
          grid-template-columns: 12px 100px 1fr;
          gap: 8px;
          align-items: center;
          padding: 2px 0;

          i {
            width: 10px;
            height: 10px;
            border-radius: 2px;
            display: inline-block;
          }

          .lbl {
            color: var(--text-muted);
          }

          .val {
            color: var(--text-strong);
            font-weight: 600;
            font-family: ui-monospace, monospace;
          }
        }
      }
    `,
  ],
})
export class CombinedMetricsChartComponent implements AfterViewInit, OnChanges {
  @Input() data: CombinedPoint[] = [];
  @Input() title = 'All metrics — next 48h';
  @Input() info = '';

  @ViewChild('host', { static: true }) host!: ElementRef<HTMLDivElement>;

  series: Series[] = [
    { key: 'temperature', label: 'Temperature', color: '#ef4444', unit: '°C' },
    { key: 'humidity', label: 'Humidity', color: '#10b981', unit: '%' },
    { key: 'precipitation', label: 'Precipitation', color: '#0ea5e9', unit: 'mm' },
    { key: 'wind_speed', label: 'Wind', color: '#8b5cf6', unit: 'km/h' },
  ];

  tipVisible = false;
  tipTime = '';
  tipValues: Record<string, string> = {};

  private overlay: any;
  private zoomBehavior: any;

  ngAfterViewInit(): void {
    queueMicrotask(() => this.render());
  }
  ngOnChanges(_: SimpleChanges): void {
    if (this.host) this.render();
  }
  @HostListener('window:resize')
  onResize(): void {
    this.render();
  }

  reset(): void {
    if (this.overlay && this.zoomBehavior) {
      this.overlay.transition().duration(400).call(this.zoomBehavior.transform, d3.zoomIdentity);
    }
  }

  private render(): void {
    if (!this.data?.length) return;
    const host = this.host.nativeElement;
    d3.select(host).selectAll('*').remove();

    const width = host.clientWidth || 700;
    const height = 300;
    const m = { top: 16, right: 18, bottom: 30, left: 44 };
    const iw = width - m.left - m.right;
    const ih = height - m.top - m.bottom;

    const svg = d3.select(host).append('svg').attr('width', width).attr('height', height);
    const g = svg.append('g').attr('transform', `translate(${m.left},${m.top})`);

    const x = d3
      .scaleTime()
      .domain(d3.extent(this.data, (d) => d.time) as [Date, Date])
      .range([0, iw]);

    const y = d3.scaleLinear().domain([0, 1]).range([ih, 0]);
    const timeFmt = d3.timeFormat('%a %H:%M') as any;

    const xAxisG = g
      .append('g')
      .attr('transform', `translate(0,${ih})`)
      .call(d3.axisBottom(x).ticks(6).tickFormat(timeFmt));

    g.append('g').call(d3.axisLeft(y).ticks(5).tickFormat((d) => `${Math.round(+d * 100)}%`));

    const maxes: Record<string, number> = {};
    for (const s of this.series) {
      maxes[s.key] = Math.max(1e-6, d3.max(this.data, (d) => d[s.key]) ?? 1);
    }

    // clip for zoom
    const clipId = `clip-${Math.random().toString(36).slice(2, 7)}`;
    svg.append('defs').append('clipPath').attr('id', clipId)
      .append('rect').attr('width', iw).attr('height', ih);

    const chart = g.append('g').attr('clip-path', `url(#${clipId})`);

    const paths: d3.Selection<SVGPathElement, CombinedPoint[], null, undefined>[] = [];

    for (const s of this.series) {
      const line = d3
        .line<CombinedPoint>()
        .x((d) => x(d.time))
        .y((d) => y(d[s.key] / maxes[s.key]))
        .curve(d3.curveMonotoneX);

      const path = chart
        .append('path')
        .datum(this.data)
        .attr('fill', 'none')
        .attr('stroke', s.color)
        .attr('stroke-width', 2.2)
        .attr('opacity', 0.95)
        .attr('data-key', s.key)
        .attr('d', line as any);

      const total = (path.node() as SVGPathElement).getTotalLength();
      path
        .attr('stroke-dasharray', `${total} ${total}`)
        .attr('stroke-dashoffset', total)
        .transition()
        .duration(900)
        .ease(d3.easeCubicInOut)
        .attr('stroke-dashoffset', 0);

      paths.push(path as any);
    }

    const guide = chart.append('line')
      .attr('y1', 0).attr('y2', ih)
      .style('stroke', 'var(--text-muted)')
      .attr('stroke-dasharray', '3 3')
      .attr('opacity', 0.5)
      .style('display', 'none');

    const dots = this.series.map((s) =>
      chart.append('circle').attr('r', 4).attr('fill', s.color)
        .attr('stroke', '#fff').attr('stroke-width', 1.5).style('display', 'none')
    );

    const bisect = d3.bisector<CombinedPoint, Date>((d) => d.time).left;

    const overlay = svg
      .append('rect')
      .attr('transform', `translate(${m.left},${m.top})`)
      .attr('width', iw)
      .attr('height', ih)
      .style('fill', 'transparent')
      .style('cursor', 'grab');

    this.overlay = overlay;

    let dragging = false;

    const zoom = d3.zoom<SVGRectElement, unknown>()
      .scaleExtent([1, 12])
      .translateExtent([[0, 0], [iw, ih]])
      .extent([[0, 0], [iw, ih]])
      .on('start', (event) => {
        if (event.sourceEvent?.type?.startsWith('mouse') ||
            event.sourceEvent?.type?.startsWith('touch')) {
          dragging = true;
          overlay.style('cursor', 'grabbing');
          this.tipVisible = false;
          guide.style('display', 'none');
          dots.forEach((d) => d.style('display', 'none'));
        }
      })
      .on('zoom', (event) => {
        const nx = event.transform.rescaleX(x);
        xAxisG.call(d3.axisBottom(nx).ticks(6).tickFormat(timeFmt));
        this.series.forEach((s, i) => {
          const ln = d3.line<CombinedPoint>()
            .x((d) => nx(d.time))
            .y((d) => y(d[s.key] / maxes[s.key]))
            .curve(d3.curveMonotoneX);
          paths[i].attr('stroke-dasharray', null).attr('stroke-dashoffset', null).attr('d', ln(this.data) as any);
        });
      })
      .on('end', () => {
        dragging = false;
        overlay.style('cursor', 'grab');
      });

    this.zoomBehavior = zoom;
    overlay.call(zoom as any);

    overlay
      .on('mouseover', () => {
        if (dragging) return;
        this.tipVisible = true;
        guide.style('display', null);
        dots.forEach((d) => d.style('display', null));
      })
      .on('mouseout', () => {
        this.tipVisible = false;
        guide.style('display', 'none');
        dots.forEach((d) => d.style('display', 'none'));
      })
      .on('mousemove', (event) => {
        if (dragging) return;
        const [mx] = d3.pointer(event);
        const t0 = d3.zoomTransform(overlay.node() as any);
        const nx = t0.rescaleX(x);
        const t = nx.invert(mx);
        const i = bisect(this.data, t, 1);
        const d0 = this.data[i - 1];
        const d1 = this.data[i] ?? d0;
        const d = !d1 || +t - +d0.time < +d1.time - +t ? d0 : d1;

        guide.attr('x1', nx(d.time)).attr('x2', nx(d.time));
        this.series.forEach((s, idx) => {
          dots[idx].attr('cx', nx(d.time)).attr('cy', y(d[s.key] / maxes[s.key]));
        });

        this.tipTime = d3.timeFormat('%a %d %b, %H:%M')(d.time);
        this.tipValues = {
          temperature: d.temperature.toFixed(1),
          humidity: d.humidity.toFixed(0),
          precipitation: d.precipitation.toFixed(1),
          wind_speed: d.wind_speed.toFixed(1),
        };
      });
  }
}
