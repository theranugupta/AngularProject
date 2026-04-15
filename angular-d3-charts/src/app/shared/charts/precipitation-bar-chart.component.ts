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

export interface PrecipPoint {
  date: Date;
  value: number;
}

@Component({
  selector: 'app-precipitation-bar-chart',
  standalone: true,
  template: `
    <div class="card">
      <div class="head">
        <div class="title">
          <h3>{{ title }}</h3>
          @if (info) { <p class="subtitle">{{ info }}</p> }
        </div>
        <span class="legend"><i [style.background]="color"></i> mm</span>
      </div>
      <div #host class="host"></div>
    </div>
  `,
  styleUrls: ['./chart.shared.scss'],
})
export class PrecipitationBarChartComponent implements AfterViewInit, OnChanges {
  @Input() data: PrecipPoint[] = [];
  @Input() title = 'Precipitation (7-day)';
  @Input() info = '';
  @Input() color = '#0ea5e9';

  @ViewChild('host', { static: true }) host!: ElementRef<HTMLDivElement>;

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

  private render(): void {
    if (!this.data?.length) return;
    const host = this.host.nativeElement;
    d3.select(host).selectAll('*').remove();

    const width = host.clientWidth || 500;
    const height = 280;
    const m = { top: 16, right: 16, bottom: 36, left: 44 };
    const iw = width - m.left - m.right;
    const ih = height - m.top - m.bottom;

    const svg = d3.select(host).append('svg').attr('width', width).attr('height', height);
    const g = svg.append('g').attr('transform', `translate(${m.left},${m.top})`);

    const x = d3
      .scaleBand()
      .domain(this.data.map((d) => d3.timeFormat('%a')(d.date)))
      .range([0, iw])
      .padding(0.25);

    const yMax = Math.max(d3.max(this.data, (d) => d.value) ?? 0, 1);
    const y = d3.scaleLinear().domain([0, yMax]).nice().range([ih, 0]);

    g.append('g').attr('transform', `translate(0,${ih})`).call(d3.axisBottom(x));
    g.append('g').call(d3.axisLeft(y).ticks(5).tickFormat((d) => `${d} mm`));

    g.selectAll('rect')
      .data(this.data)
      .enter()
      .append('rect')
      .attr('x', (d) => x(d3.timeFormat('%a')(d.date)) ?? 0)
      .attr('width', x.bandwidth())
      .attr('y', ih)
      .attr('height', 0)
      .attr('fill', this.color)
      .attr('rx', 4)
      .transition()
      .duration(700)
      .delay((_, i) => i * 60)
      .attr('y', (d) => y(d.value))
      .attr('height', (d) => ih - y(d.value));

    g.selectAll('text.label')
      .data(this.data)
      .enter()
      .append('text')
      .attr('class', 'label')
      .attr('x', (d) => (x(d3.timeFormat('%a')(d.date)) ?? 0) + x.bandwidth() / 2)
      .attr('y', (d) => y(d.value) - 6)
      .attr('text-anchor', 'middle')
      .attr('font-size', 11)
      .attr('fill', 'currentColor')
      .text((d) => (d.value > 0 ? d.value.toFixed(1) : ''));
  }
}
