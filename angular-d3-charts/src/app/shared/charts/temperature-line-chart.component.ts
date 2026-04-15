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

export interface TempPoint {
  time: Date;
  value: number;
}

@Component({
  selector: 'app-temperature-line-chart',
  standalone: true,
  template: `
    <div class="card">
      <div class="head">
        <div class="title">
          <h3>{{ title }}</h3>
          @if (info) { <p class="subtitle">{{ info }}</p> }
        </div>
        <div class="controls">
          <span class="legend"><i [style.background]="color"></i> {{ unit }}</span>
          <button class="reset-btn" type="button" (click)="reset()" title="Reset zoom">↺</button>
        </div>
      </div>
      <div #host class="host"></div>
      <p class="hint">💡 scroll / pinch to zoom · drag to pan · ↺ resets</p>
    </div>
  `,
  styleUrls: ['./chart.shared.scss'],
})
export class TemperatureLineChartComponent implements AfterViewInit, OnChanges {
  @Input() data: TempPoint[] = [];
  @Input() title = 'Temperature (next 48h)';
  @Input() info = '';
  @Input() color = '#ef4444';
  @Input() unit = '°C';

  @ViewChild('host', { static: true }) host!: ElementRef<HTMLDivElement>;

  private overlay: any;
  private zoomBehavior: any;

  ngAfterViewInit(): void {
    queueMicrotask(() => this.render());
    setTimeout(() => this.render(), 350);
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
      this.overlay
        .transition()
        .duration(400)
        .call(this.zoomBehavior.transform, d3.zoomIdentity);
    }
  }

  private render(): void {
    if (!this.data?.length) return;
    const host = this.host.nativeElement;
    d3.select(host).selectAll('*').remove();

    const width = host.clientWidth || 600;
    const height = 280;
    const m = { top: 16, right: 20, bottom: 30, left: 44 };
    const iw = width - m.left - m.right;
    const ih = height - m.top - m.bottom;

    const svg = d3.select(host).append('svg').attr('width', width).attr('height', height);
    const g = svg.append('g').attr('transform', `translate(${m.left},${m.top})`);

    const x = d3
      .scaleTime()
      .domain(d3.extent(this.data, (d) => d.time) as [Date, Date])
      .range([0, iw]);

    const yExt = d3.extent(this.data, (d) => d.value) as [number, number];
    const y = d3.scaleLinear().domain([yExt[0] - 2, yExt[1] + 2]).nice().range([ih, 0]);

    const timeFmt = d3.timeFormat('%a %H:%M') as any;

    const xAxisG = g
      .append('g')
      .attr('transform', `translate(0,${ih})`)
      .call(d3.axisBottom(x).ticks(6).tickFormat(timeFmt));

    g.append('g').call(d3.axisLeft(y).ticks(5).tickFormat((d) => `${d}°`));

    // gradient
    const gradId = `tg-${Math.random().toString(36).slice(2, 7)}`;
    const grad = svg
      .append('defs')
      .append('linearGradient')
      .attr('id', gradId)
      .attr('x1', '0').attr('x2', '0').attr('y1', '0').attr('y2', '1');
    grad.append('stop').attr('offset', '0%').attr('stop-color', this.color).attr('stop-opacity', 0.45);
    grad.append('stop').attr('offset', '100%').attr('stop-color', this.color).attr('stop-opacity', 0);

    // clip path so zoomed content stays inside the plot area
    const clipId = `clip-${Math.random().toString(36).slice(2, 7)}`;
    svg.append('defs').append('clipPath').attr('id', clipId)
      .append('rect').attr('width', iw).attr('height', ih);

    const chart = g.append('g').attr('clip-path', `url(#${clipId})`);

    const areaGen = d3.area<TempPoint>()
      .x((d) => x(d.time))
      .y0(ih)
      .y1((d) => y(d.value))
      .curve(d3.curveMonotoneX);

    const lineGen = d3.line<TempPoint>()
      .x((d) => x(d.time))
      .y((d) => y(d.value))
      .curve(d3.curveMonotoneX);

    const areaPath = chart
      .append('path')
      .datum(this.data)
      .attr('fill', `url(#${gradId})`)
      .attr('d', areaGen as any);

    const linePath = chart
      .append('path')
      .datum(this.data)
      .attr('fill', 'none')
      .attr('stroke', this.color)
      .attr('stroke-width', 2.5)
      .attr('d', lineGen as any);

    const total = (linePath.node() as SVGPathElement).getTotalLength();
    linePath
      .attr('stroke-dasharray', `${total} ${total}`)
      .attr('stroke-dashoffset', total)
      .transition()
      .duration(900)
      .ease(d3.easeCubicInOut)
      .attr('stroke-dashoffset', 0);

    // hover focus (inside chart so it gets clipped during pan)
    const focus = chart.append('g').style('display', 'none');
    focus.append('circle').attr('r', 4).attr('fill', this.color).attr('stroke', '#fff').attr('stroke-width', 1.5);
    const tip = focus
      .append('text')
      .attr('y', -10)
      .attr('text-anchor', 'middle')
      .attr('font-size', 12)
      .attr('font-weight', 600)
      .style('fill', 'var(--text-strong)');

    const bisect = d3.bisector<TempPoint, Date>((d) => d.time).left;

    // overlay for zoom + hover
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
          focus.style('display', 'none');
        }
      })
      .on('zoom', (event) => {
        const nx = event.transform.rescaleX(x);
        xAxisG.call(d3.axisBottom(nx).ticks(6).tickFormat(timeFmt));
        const nLine = d3.line<TempPoint>().x((d) => nx(d.time)).y((d) => y(d.value)).curve(d3.curveMonotoneX);
        const nArea = d3.area<TempPoint>().x((d) => nx(d.time)).y0(ih).y1((d) => y(d.value)).curve(d3.curveMonotoneX);
        linePath.attr('stroke-dasharray', null).attr('stroke-dashoffset', null).attr('d', nLine(this.data) as any);
        areaPath.attr('d', nArea(this.data) as any);
      })
      .on('end', () => {
        dragging = false;
        overlay.style('cursor', 'grab');
      });

    this.zoomBehavior = zoom;
    overlay.call(zoom as any);

    overlay
      .on('mouseover', () => !dragging && focus.style('display', null))
      .on('mouseout', () => focus.style('display', 'none'))
      .on('mousemove', (event) => {
        if (dragging) return;
        const t0 = d3.zoomTransform(overlay.node() as any);
        const nx = t0.rescaleX(x);
        const [mx] = d3.pointer(event);
        const t = nx.invert(mx);
        const i = bisect(this.data, t, 1);
        const d0 = this.data[i - 1];
        const d1 = this.data[i] ?? d0;
        const d = !d1 || +t - +d0.time < +d1.time - +t ? d0 : d1;
        focus.attr('transform', `translate(${nx(d.time)},${y(d.value)})`);
        tip.text(`${d.value.toFixed(1)}${this.unit}`);
      });
  }
}
