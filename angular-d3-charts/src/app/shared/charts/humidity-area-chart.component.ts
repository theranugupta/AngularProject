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

export interface HumidityPoint {
  time: Date;
  value: number;
}

@Component({
  selector: 'app-humidity-area-chart',
  standalone: true,
  template: `
    <div class="card">
      <div class="head">
        <div class="title">
          <h3>{{ title }}</h3>
          @if (info) { <p class="subtitle">{{ info }}</p> }
        </div>
        <div class="controls">
          <span class="legend"><i [style.background]="color"></i> %</span>
          <button class="reset-btn" type="button" (click)="reset()" title="Reset zoom">↺</button>
        </div>
      </div>
      <div #host class="host"></div>
      <p class="hint">💡 scroll / pinch to zoom · drag to pan · ↺ resets</p>
    </div>
  `,
  styleUrls: ['./chart.shared.scss'],
})
export class HumidityAreaChartComponent implements AfterViewInit, OnChanges {
  @Input() data: HumidityPoint[] = [];
  @Input() title = 'Humidity (next 48h)';
  @Input() info = '';
  @Input() color = '#10b981';

  @ViewChild('host', { static: true }) host!: ElementRef<HTMLDivElement>;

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

    const width = host.clientWidth || 600;
    const height = 240;
    const m = { top: 16, right: 16, bottom: 30, left: 40 };
    const iw = width - m.left - m.right;
    const ih = height - m.top - m.bottom;

    const svg = d3.select(host).append('svg').attr('width', width).attr('height', height);
    const g = svg.append('g').attr('transform', `translate(${m.left},${m.top})`);

    const x = d3
      .scaleTime()
      .domain(d3.extent(this.data, (d) => d.time) as [Date, Date])
      .range([0, iw]);
    const y = d3.scaleLinear().domain([0, 100]).range([ih, 0]);

    const timeFmt = d3.timeFormat('%a %H:%M') as any;

    const xAxisG = g
      .append('g')
      .attr('transform', `translate(0,${ih})`)
      .call(d3.axisBottom(x).ticks(5).tickFormat(timeFmt));

    g.append('g').call(d3.axisLeft(y).ticks(5).tickFormat((d) => `${d}%`));

    const gradId = `hg-${Math.random().toString(36).slice(2, 7)}`;
    const grad = svg
      .append('defs')
      .append('linearGradient')
      .attr('id', gradId)
      .attr('x1', '0').attr('x2', '0').attr('y1', '0').attr('y2', '1');
    grad.append('stop').attr('offset', '0%').attr('stop-color', this.color).attr('stop-opacity', 0.5);
    grad.append('stop').attr('offset', '100%').attr('stop-color', this.color).attr('stop-opacity', 0.05);

    const clipId = `clip-${Math.random().toString(36).slice(2, 7)}`;
    svg.append('defs').append('clipPath').attr('id', clipId)
      .append('rect').attr('width', iw).attr('height', ih);

    const chart = g.append('g').attr('clip-path', `url(#${clipId})`);

    const areaGen = d3.area<HumidityPoint>()
      .x((d) => x(d.time))
      .y0(ih)
      .y1((d) => y(d.value))
      .curve(d3.curveMonotoneX);

    const lineGen = d3.line<HumidityPoint>()
      .x((d) => x(d.time))
      .y((d) => y(d.value))
      .curve(d3.curveMonotoneX);

    const areaPath = chart.append('path').datum(this.data).attr('fill', `url(#${gradId})`).attr('d', areaGen as any);
    const linePath = chart.append('path').datum(this.data).attr('fill', 'none').attr('stroke', this.color).attr('stroke-width', 2).attr('d', lineGen as any);

    // overlay + zoom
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
        xAxisG.call(d3.axisBottom(nx).ticks(5).tickFormat(timeFmt));
        const nArea = d3.area<HumidityPoint>().x((d) => nx(d.time)).y0(ih).y1((d) => y(d.value)).curve(d3.curveMonotoneX);
        const nLine = d3.line<HumidityPoint>().x((d) => nx(d.time)).y((d) => y(d.value)).curve(d3.curveMonotoneX);
        areaPath.attr('d', nArea(this.data) as any);
        linePath.attr('d', nLine(this.data) as any);
      })
      .on('end', () => overlay.style('cursor', 'grab'));

    this.zoomBehavior = zoom;
    overlay.call(zoom as any);
  }
}
