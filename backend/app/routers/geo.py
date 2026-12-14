from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.dependencies import get_current_user
from app.schemas.geo import CitiesOut, CityOut
from app.services import geo

router = APIRouter(prefix="/geo", tags=["geo"], dependencies=[Depends(get_current_user)])


@router.get("/cities")
def get_cities(q: str = Query(min_length=2)) -> CitiesOut:
    try:
        cities = geo.search_cities(q.strip(), count=5)
    except geo.GeoServiceError:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Не удалось загрузить подсказки, введи город целиком",
        )
    # Геокодер бывает отдаёт несколько точек с одинаковой подписью
    # («Казань, Кировская область» трижды). Человек их не различит, оставляем первую.
    unique: dict[tuple, CityOut] = {}
    for city in cities:
        key = (city.name, city.region, city.country)
        if key not in unique:
            unique[key] = CityOut(
                name=city.name,
                region=city.region,
                country=city.country,
                lat=round(city.lat, 2),
                lon=round(city.lon, 2),
            )
    return CitiesOut(cities=list(unique.values()))


@router.get("/reverse")
def get_city_by_coordinates(lat: float = Query(ge=-90, le=90), lon: float = Query(ge=-180, le=180)) -> CityOut:
    try:
        city = geo.place_by_coordinates(lat, lon)
    except geo.GeoServiceError:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=geo.CITY_BY_COORDINATES_FAILED)
    if city is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=geo.CITY_BY_COORDINATES_FAILED)
    # Координаты — присланные, а не центр города: их фронт отправит в PATCH /users/me (API.md)
    return CityOut(name=city.name, region=city.region, country=city.country, lat=round(lat, 2), lon=round(lon, 2))
