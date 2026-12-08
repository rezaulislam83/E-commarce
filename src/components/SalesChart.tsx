import React, { useEffect, useRef } from 'react';
import Chart from 'chart.js/auto';
import { formatPrice, localizeDigits } from '../../shared/commerce';
import type { Lang } from '../../shared/types';

interface SalesChartProps {
  data: { date: string; revenue: number; orders: number }[];
  lang: Lang;
  revenueLabel: string;
}

export function SalesChart({ data, lang, revenueLabel }: SalesChartProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (chartRef.current) {
      chartRef.current.destroy();
    }

    const labels = data.map((d) => localizeDigits(d.date.slice(5), lang));
    const revenues = data.map((d) => d.revenue);

    chartRef.current = new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: revenueLabel,
            data: revenues,
            backgroundColor: '#0F4C3A',
            borderRadius: 4,
            maxBarThickness: 28,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => formatPrice(Number(ctx.parsed.y || 0), lang),
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: '#525866', font: { size: 11 } },
          },
          y: {
            beginAtZero: true,
            grid: { color: '#E4E6EB' },
            ticks: {
              color: '#525866',
              font: { size: 11 },
              callback: (v) => `৳${localizeDigits(String(v), lang)}`,
            },
          },
        },
      },
    });

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, [data, lang, revenueLabel]);

  return (
    <div className="relative h-64 w-full">
      <canvas ref={canvasRef} aria-label={revenueLabel} />
    </div>
  );
}
