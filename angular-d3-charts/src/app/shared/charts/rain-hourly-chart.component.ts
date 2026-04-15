import { DatePipe } from '@angular/common';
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

export interface RainPoint {
  time: Date;
  value: number; // mm
}

@Component({
  selector: 'app-rain-hourly-chart',
  standalone: true,
  imports: [DatePipe],
  template: `
    <div class="card">
      <div class="head">
        <div class="title">
          <h3>{{ title }}</h3>
          @if (info) { <p class="subtitle">{{ info }}</p> }
        </div>
        <div class="controls">
          <span class="legend"><i [style.background]="color"></i> rain (mm)</span>
          <button class="reset-btn" type="button" (click)="reset()" title="Reset zoom">↺</button>
        </div>
      </div>
      <div #host class="host"></div>
      <div class="summary">
        Total rain over next 48 h:
        <strong>{{ total.toFixed(1) }} mm</strong>
        @if (peak && peak.value > 0) {
          · peak <strong>{{ peak.value.toFixed(1) }} mm</strong>
          at {{ peak.time | date: 'EEE HH:mm' }}
        }
      </div>
      <p class="hint">💡 scroll / pinch to zoom · drag to pan · ↺ resets</p>
    </div>
  `,
  styleUrls: ['./chart.shared.scss'],
  styles: [
    `
      .summary {
        margin-top: 10px;
        padding: 10px 12px;
        border-radius: 8px;
        background: var(--bg-elev);
        border: 1px solid var(--border);
        color: var(--text);
        font-size: 0.85rem;

        strong {
          color: var(--info);
        }
      }
    `,
  ],
})
export class RainHourlyChartComponent implements AfterViewInit, OnChanges {
  @Input() data: RainPoint[] = [];
  @Input() title = '🌧️ Rainfall — next 48h';
  @Input() info = '';
  @Input() color = '#0ea5e9';

  @ViewChild('host', { static: true }) host!: ElementRef<HTMLDivElement>;

  total = 0;
  peak: RainPoint | null = null;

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
    if (!this.data?.length) {
      this.total = 0;
      this.peak = null;
      return;
    }
    this.total = d3.sum(this.data, (d) => d.value);
    this.peak = this.data.reduce((a, b) => (b.value > a.value ? b : a), this.data[0]);

    const host = this.host.nativeElement;
    d3.select(host).selectAll('*').remove();

    const width = host.clientWidth || 700;
    const height = 260;
    const m = { top: 16, right: 16, bottom: 32, left: 44 };
    const iw = width - m.left - m.right;
    const ih = height - m.top - m.bottom;

    const svg = d3.select(host).append('svg').attr('width', width).attr('height', height);
    const g = svg.append('g').attr('transform', `translate(${m.left},${m.top})`);

    // Use time scale so we can zoom/pan; bars rendered at x(time) with width=hourSpan*0.85
    const times = this.data.map((d) => d.time);
    const x = d3
      .scaleTime()
      .domain([
        d3.min(times) as Date,
        new Date((d3.max(times) as Date).getTime() + 60 * 60 * 1000), // +1h to include last bar
      ])
      .range([0, iw]);

    const yMax = Math.max(d3.max(this.data, (d) => d.value) ?? 0, 0.5);
    const y = d3.scaleLinear().domain([0, yMax]).nice().range([ih, 0]);

    const timeFmt = d3.timeFormat('%a %H') as any;

    const xAxisG = g
      .append('g')
      .attr('transform', `translate(0,${ih})`)
      .call(d3.axisBottom(x).ticks(8).tickFormat(timeFmt));

    g.append('g').call(d3.axisLeft(y).ticks(5).tickFormat((d) => `${d} mm`));

    const gradId = `rg-${Math.random().toString(36).slice(2, 7)}`;
    const grad = svg
      .append('defs')
      .append('linearGradient')
      .attr('id', gradId)
      .attr('x1', '0').attr('x2', '0').attr('y1', '0').attr('y2', '1');
    grad.append('stop').attr('offset', '0%').attr('stop-color', this.color);
    grad.append('stop').attr('offset', '100%').attr('stop-color', this.color).attr('stop-opacity', 0.4);

    const clipId = `clip-${Math.random().toString(36).slice(2, 7)}`;
    svg.append('defs').append('clipPath').attr('id', clipId)
      .append('rect').attr('width', iw).attr('height', ih);

    const chart = g.append('g').attr('clip-path', `url(#${clipId})`);

    const hourMs = 60 * 60 * 1000;
    const barWidth = (nx: d3.ScaleTime<number, number>) =>
      Math.max(1, (nx(new Date(+times[0] + hourMs)) - nx(times[0])) * 0.86);

    const bars = chart
      .selectAll('rect.bar')
      .data(this.data)
      .enter()
      .append('rect')
      .attr('class', 'bar')
      .attr('x', (d) => x(d.time))
      .attr('width', barWidth(x))
      .attr('y', ih)
      .attr('height', 0)
      .attr('fill', `url(#${gradId})`)
      .attr('rx', 2);

    bars
      .transition()
      .duration(700)
      .delay((_, i) => i * 8)
      .attr('y', (d) => y(d.value))
      .attr('height', (d) => ih - y(d.value));

    // Tooltip layer (outside clip so it's never cut)
    const tip = g.append('g').style('display', 'none').style('pointer-events', 'none');
    const tipRect = tip.append('rect')
      .style('fill', 'var(--text-strong)')
      .attr('opacity', 0.92)
      .attr('rx', 4);
    const tipText = tip.append('text')
      .style('fill', 'var(--bg)')
      .attr('font-size', 11)
      .attr('font-weight', 700)
      .attr('text-anchor', 'middle')
      .attr('dy', '0.85em');

    const overlay = svg
      .append('rect')
      .attr('transform', `translate(${m.left},${m.top})`)
      .attr('width', iw)
      .attr('height', ih)
      .style('fill', 'transparent')
      .style('cursor', 'grab');

    this.overlay = overlay;

    const zoom = d3.zoom<SVGRectElement, unknown>()
      .scaleExtent([1, 12])
      .translateExtent([[0, 0], [iw, ih]])
      .extent([[0, 0], [iw, ih]])
      .on('start', () => overlay.style('cursor', 'grabbing'))
      .on('zoom', (event) => {
        const nx = event.transform.rescaleX(x);
        xAxisG.call(d3.axisBottom(nx).ticks(8).tickFormat(timeFmt));
        bars
          .attr('x', (d) => nx(d.time))
          .attr('width', barWidth(nx));
      })
      .on('end', () => overlay.style('cursor', 'grab'));

    this.zoomBehavior = zoom;
    overlay.call(zoom as any);

    // Hover tooltip based on nearest hour in current zoom
    overlay
      .on('mouseover', () => tip.style('display', null))
      .on('mouseout', () => tip.style('display', 'none'))
      .on('mousemove', (event) => {
        const [mx] = d3.pointer(event);
        const t0 = d3.zoomTransform(overlay.node() as any);
        const nx = t0.rescaleX(x);
        const t = nx.invert(mx);
        // Nearest data point
        let nearest = this.data[0];
        let nd = Math.abs(+t - +nearest.time);
        for (const p of this.data) {
          const dist = Math.abs(+t - +p.time);
          if (dist < nd) {
            nd = dist;
            nearest = p;
          }
        }
        const bx = nx(nearest.time) + barWidth(nx) / 2;
        const by = y(nearest.value) - 16;
        const label = `${nearest.value.toFixed(1)} mm · ${d3.timeFormat('%a %H:00')(nearest.time)}`;
        tipText.text(label).attr('x', bx).attr('y', by);
        const bbox = (tipText.node() as SVGTextElement).getBBox();
        tipRect
          .attr('x', bbox.x - 6)
          .attr('y', bbox.y - 3)
          .attr('width', bbox.width + 12)
          .attr('height', bbox.height + 6);
      });
  }
}
